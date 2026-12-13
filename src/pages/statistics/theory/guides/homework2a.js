// src/pages/statistics/theory/guides/homework2a.js
// Le guide della teoria dell'Homework #2, per chi non conosce la statistica:
// di ogni sezione, riquadro di formule e tabella la domanda a cui risponde, e
// pochi passi con parole di tutti i giorni (chartkit/kitSteps.js, explain).
// La chiave e' il posto del testo: 'sezione', 'sezione/formula-1' e
// 'sezione/table-1', contati dentro la sezione (TheoryPage.jsx). I pezzi di
// una formula si trovano dal loro testo, uguale nelle due lingue o scritto in
// tutte e due; quelli di una tabella da righe, colonne e caselle; quelli di
// una sezione dai blocchi. I piccoli grafici disegnano quello che dice il
// testo, con le parti chiamate come i suoi pezzi, cosi' che si accendono
// insieme; i loro comandi esistono solo nella guida. I numeri vengono dalla
// libreria dell'homework, con la chiave, il messaggio e il corpus della
// pagina: nessuno e' scritto a mano. La libreria porta con se' il corpus: la
// pagina carica queste guide dopo di se' (Theory2a.jsx).
import * as hw from '../../hw2a/homework2a.js';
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

/** What a generator of the library returns once it has run to the end. */
const finish = (steps) => {
  let r = steps.next();
  while (!r.done) r = steps.next();
  return r.value;
};

/** A probability as a number out of 100. */
const percent = (c, v) => `${c.F.num(100 * v, 1)}%`;

/** The language model of the page: the smoothing chosen on the validation chapters, and the models it gives. */
const language = once(() => {
  const smoothing = finish(hw.chooseSmoothingSteps());
  return hw.languageModels(smoothing.betas);
});

// ---------------------------------------------------------------------------
// 1.1 Curve ellittiche su un campo finito
// ---------------------------------------------------------------------------

const curvesSection = explain(
  ['Che cos\'è una curva ellittica per la crittografia?', 'What is an elliptic curve for cryptography?'],
  { pieces: blocks(4) },
  light('b0', [
    'I punti (x, y) con y² = x³ + ax + b modulo un primo p, più un punto all\'infinito. Si sommano con la regola della corda e della tangente, e formano un gruppo.',
    'The points (x, y) with y² = x³ + ax + b modulo a prime p, plus a point at infinity. They are added with the chord and tangent rule, and form a group.',
  ]),
  pick(
    ['Per calcolare kP con un k di 256 bit, quante operazioni servono?', 'To compute kP with a 256-bit k, how many operations are needed?'],
    [
      [['Qualche centinaio', 'A few hundred'], true, ['Double-and-add legge k in binario: un raddoppio a ogni bit e una somma per ogni 1, circa 256 + 256 al massimo.', 'Double-and-add reads k in binary: a doubling at every bit and an addition for every 1, about 256 + 256 at most.']],
      [['2^256, una somma alla volta', '2^256, one addition at a time'], false, ['Sommare P k volte sarebbe impossibile; raddoppiando si arriva in qualche centinaio di passi.', 'Adding P k times would be impossible; by doubling it takes a few hundred steps.']],
      [['Un milione', 'A million'], false, ['Molte meno: il costo cresce con il numero di bit di k, non con k.', 'Far fewer: the cost grows with the number of bits of k, not with k.']],
    ],
    { hide: 'b2' },
  ),
  light('b2', [
    'Double-and-add: si legge k in binario, si raddoppia a ogni bit e si somma P quando il bit è 1. Un k di 256 bit costa qualche centinaio di operazioni.',
    'Double-and-add: k is read in binary, doubled at every bit, and P is added when the bit is 1. A 256-bit k costs a few hundred operations.',
  ]),
  light('b3', [
    'Il numero di punti sta vicino a p + 1 (Hasse), e l\'ordine di ogni punto lo divide (Lagrange). Il gruppo di secp256k1 ha ordine primo: ogni punto lo genera tutto.',
    'The number of points lies near p + 1 (Hasse), and the order of every point divides it (Lagrange). The group of secp256k1 has prime order: every point generates all of it.',
  ]),
  so([
    'Un insieme di punti che si sommano come numeri: kP si calcola in fretta, e tornare da kP a k è difficilissimo.',
    'A set of points that add up like numbers: kP is quick to compute, and getting back from kP to k is extremely hard.',
  ]),
);

/**
 * The chord and tangent rule on the real curve y^2 = x^3 + 7, the shape of
 * secp256k1 over the reals, where the rule can be seen: P is fixed, Q is
 * P itself (doubling) or one of three points; the line through them meets
 * the curve in a third point, whose mirror image is P + Q.
 */
const B = 7;
const onCurve = (x) => Math.sqrt(x ** 3 + B);
const P_X = -1;
const X_MAX = 3;
const Q_CHOICES = Object.freeze([P_X, 0, 1, 2]);

const chordAt = byKey((qx) => {
  const p = [P_X, onCurve(P_X)];
  const q = [qx, onCurve(qx)];
  const doubling = qx === P_X;
  const lambda = doubling ? (3 * p[0] ** 2) / (2 * p[1]) : (q[1] - p[1]) / (q[0] - p[0]);
  const x = lambda ** 2 - p[0] - q[0];
  const y = lambda * (p[0] - x) - p[1];
  return { qx, doubling, lambda, p, q, third: [x, -y], sum: [x, y] };
});

const curveFigure = (c) => {
  const { doubling, lambda, p, q, third, sum } = c.data;
  const start = -Math.cbrt(B);
  const branch = Array.from({ length: 121 }, (_, i) => start + (X_MAX - start) * (i / 120) ** 2);
  const upper = branch.map((x) => [x, onCurve(Math.max(start, x))]);
  const lower = branch.map((x) => [x, -onCurve(Math.max(start, x))]);
  const say = (name) => (x, y) => `${name} = (${c.F.num(x, 2)}; ${c.F.num(y, 2)})`;
  return {
    x0: -2.4,
    x1: X_MAX,
    y0: -6,
    y1: 6,
    xTicks: [-2, -1, 0, 1, 2, 3],
    yTicks: [-4, 0, 4],
    xName: 'x',
    yName: 'y',
    curves: [{ points: [...lower.reverse(), ...upper], color: 6, width: 1.8 }],
    lines: [{ a: p[1] - lambda * p[0], b: lambda, along: 'x', color: doubling ? 2 : 0, width: 1.6, part: doubling ? 'tangent' : 'chord' }],
    segments: [{ list: [third[0], third[1], sum[0], sum[1]], color: 1, part: 'result' }],
    markers: [
      { x: p[0], y: p[1], color: 0, radius: 5, say: say('P') },
      ...(doubling ? [] : [{ x: q[0], y: q[1], color: 0, radius: 5, say: say('Q') }]),
      { x: third[0], y: third[1], color: 6, radius: 4, say: say('-R') },
      { x: sum[0], y: sum[1], color: 1, radius: 6, part: 'result', say: say(doubling ? '2P' : 'P + Q') },
    ],
    texts: [
      { x: p[0], y: p[1], text: 'P', color: 0, bold: true, dx: -14, dy: -8 },
      ...(doubling ? [] : [{ x: q[0], y: q[1], text: 'Q', color: 0, bold: true, dy: -10 }]),
      { x: sum[0], y: sum[1], text: doubling ? '2P' : 'P + Q', color: 1, bold: true, dy: 16, part: 'result' },
    ],
  };
};

const curvesFormula = explain(
  ['Come si sommano due punti della curva?', 'How are two points of the curve added?'],
  {
    pieces: {
      chord: { line: 0 },
      tangent: { line: 1 },
      result: { line: 2 },
      inverse: { line: 3 },
    },
    params: { qx: 1 },
    controls: (c) => [slider('qx', Q_CHOICES, (v) => (v === P_X ? ['Q = P: raddoppio', 'Q = P: doubling'] : [`Q con x = ${v}`, `Q with x = ${v}`]))(c)],
    data: (p) => chordAt(p.qx),
    figure: curveFigure,
    label: ['La regola della corda e della tangente sulla curva reale y² = x³ + 7: la retta per P e Q, il terzo punto e il suo simmetrico P + Q', 'The chord and tangent rule on the real curve y² = x³ + 7: the line through P and Q, the third point and its mirror image P + Q'],
  },
  tell([
    'Sui numeri reali la regola si vede: la curva y² = x³ + 7, la stessa di secp256k1. Modulo p le stesse formule danno punti sparsi, ma il conto è identico.',
    'Over the real numbers the rule can be seen: the curve y² = x³ + 7, the same as secp256k1. Modulo p the same formulas give scattered points, but the computation is identical.',
  ]),
  light('chord', (c) => [
    `Per due punti diversi λ è la pendenza della retta che li unisce: qui λ = ${c.F.num(c.data.lambda, 3)}. La retta blu taglia la curva in un terzo punto.`,
    `For two different points λ is the slope of the line through them: here λ = ${c.F.num(c.data.lambda, 3)}. The blue line cuts the curve in a third point.`,
  ]),
  light('result', [
    'Le formule danno il terzo punto già ribaltato: P + Q è il simmetrico rispetto all\'asse x del terzo incontro, il punto rosso.',
    'The formulas give the third point already flipped: P + Q is the mirror image across the x axis of the third meeting point, the red point.',
  ]),
  pick(
    ['E se Q coincide con P?', 'And if Q coincides with P?'],
    [
      [['Si usa la tangente in P', 'The tangent at P is used'], true, ['Una retta per un punto solo non è definita: si prende la tangente, con pendenza (3x² + a)/(2y). È il raddoppio.', 'A line through a single point is not defined: the tangent is taken, with slope (3x² + a)/(2y). It is the doubling.']],
      [['Non si può fare', 'It cannot be done'], false, ['Si può: è il raddoppio, il passo più usato di double-and-add.', 'It can: it is the doubling, the most used step of double-and-add.']],
      [['Il risultato è O', 'The result is O'], false, ['O viene da P + (-P), con la retta verticale. P + P è il raddoppio.', 'O comes from P + (-P), with the vertical line. P + P is the doubling.']],
    ],
  ),
  move('qx', (p) => p.qx === P_X, ['Portate Q su P.', 'Bring Q onto P.'], {
    after: (c) => [
      `La retta diventa la tangente in P, con pendenza ${c.F.num(c.data.lambda, 3)}: incontra la curva in un altro punto, e il suo simmetrico è 2P = (${c.F.num(c.data.sum[0], 2)}; ${c.F.num(c.data.sum[1], 2)}).`,
      `The line becomes the tangent at P, with slope ${c.F.num(c.data.lambda, 3)}: it meets the curve at another point, and its mirror image is 2P = (${c.F.num(c.data.sum[0], 2)}; ${c.F.num(c.data.sum[1], 2)}).`,
    ],
  }),
  light('tangent', [
    'È la seconda riga: λ = (3x_P² + a)/(2y_P), la pendenza della tangente. Raddoppi e somme bastano per calcolare kP.',
    'It is the second line: λ = (3x_P² + a)/(2y_P), the slope of the tangent. Doublings and additions are enough to compute kP.',
  ]),
  light('inverse', [
    'Modulo p non si divide: si moltiplica per l\'inverso, con il piccolo teorema di Fermat o con l\'algoritmo di Euclide esteso.',
    'Modulo p there is no division: one multiplies by the inverse, with Fermat\'s little theorem or the extended Euclidean algorithm.',
  ]),
  so([
    'Con una retta: per i due punti, o tangente se coincidono. Il terzo incontro con la curva, ribaltato, è la somma.',
    'With a line: through the two points, or tangent if they coincide. The third meeting with the curve, flipped, is the sum.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.2 Coppie di chiavi e logaritmo discreto
// ---------------------------------------------------------------------------

/** The cost of the generic attacks, about √n: half the bits of the order of secp256k1, and half the bits of the toy keys. */
const ecdlpFacts = once(() => ({ real: hw.SECP256K1.n.toString(2).length / 2, toy: hw.KEY_BITS / 2 }));

const ecdlpSection = explain(
  ['Perché da K = kG non si risale a k?', 'Why can k not be recovered from K = kG?'],
  { pieces: blocks(2), data: ecdlpFacts },
  light('b0', (c) => [
    `La chiave privata è k, quella pubblica K = kG. Da k a K si va in fretta; da K a k servono circa √n operazioni: 2^${c.data.real} per secp256k1.`,
    `The private key is k, the public one K = kG. From k to K is quick; from K to k takes about √n operations: 2^${c.data.real} for secp256k1.`,
  ]),
  pick(
    [`Lo schema giocattolo usa la curva vera, ma k < 2^${hw.KEY_BITS}. Quanto costa trovare k?`, `The toy scheme uses the real curve, but k < 2^${hw.KEY_BITS}. How much does finding k cost?`],
    [
      [(c) => [`Circa 2^${c.data.toy} operazioni`, `About 2^${c.data.toy} operations`], true, ['Gli attacchi generici costano la radice del numero di chiavi possibili: con 2^32 chiavi, 2^16. Una frazione di secondo.', 'Generic attacks cost the square root of the number of possible keys: with 2^32 keys, 2^16. A fraction of a second.']],
      [(c) => [`2^${c.data.real}, come la curva vera`, `2^${c.data.real}, like the real curve`], false, ['Conta l\'insieme da cui è estratta la chiave, non la curva.', 'What counts is the set the key is drawn from, not the curve.']],
      [['Impossibile', 'Impossible'], false, ['Con poche chiavi possibili è facilissimo: è proprio la debolezza dello schema giocattolo.', 'With few possible keys it is very easy: it is exactly the weakness of the toy scheme.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'La sicurezza dipende dalla grandezza dell\'insieme da cui è estratta la chiave, non solo dalla curva: con k fra 1 e 2^32 - 1 lo schema cade subito.',
    'The security depends on the size of the set the key is drawn from, not just the curve: with k between 1 and 2^32 - 1 the scheme falls at once.',
  ]),
  so([
    'Perché tornare indietro è il logaritmo discreto, che costa circa la radice del numero di chiavi: enorme solo se le chiavi possibili sono tante.',
    'Because going back is the discrete logarithm, which costs about the square root of the number of keys: huge only if the possible keys are many.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.3 Lo schema giocattolo: ElGamal su curva ellittica
// ---------------------------------------------------------------------------

/** The same byte encrypted twice with the page's key: the two blocks have different ciphertexts. */
const twice = once(() => {
  const scheme = hw.toyScheme(hw.DEFAULT_KEY);
  const { blocks: b } = scheme.encrypt('HH');
  const head = (P) => hw.pointHex(P).slice(0, 10);
  return { first: head(b[0].C1), second: head(b[1].C1), size: hw.ciphertextBytes(b).length / b.length, back: scheme.decrypt(b).text };
});

const elgamalSection = explain(
  ['Come si cifra con una coppia di chiavi?', 'How is a message encrypted with a key pair?'],
  { pieces: blocks(6), data: twice },
  light('b0', [
    'Per cifrare l\'homework usa il metodo standard per una coppia di chiavi su curva: ElGamal, di Koblitz (1987), dallo schema di ElGamal del 1985.',
    'To encrypt, the homework uses the standard method for a key pair on a curve: ElGamal, by Koblitz (1987), from ElGamal\'s scheme of 1985.',
  ]),
  light('b2', [
    'Il destinatario ricostruisce lo stesso punto segreto del mittente: kC1 = k(rG) = r(kG) = rK. Senza r né k calcolarlo è il problema di Diffie-Hellman.',
    'The receiver rebuilds the same secret point as the sender: kC1 = k(rG) = r(kG) = rK. Without r or k computing it is the Diffie-Hellman problem.',
  ]),
  pick(
    ['Lo stesso messaggio cifrato due volte dà...', 'The same message encrypted twice gives...'],
    [
      [['Due cifrati diversi', 'Two different ciphertexts'], true, (c) => [`Il nonce r è nuovo ogni volta: con la chiave della pagina "H" diventa ${c.data.first}... e poi ${c.data.second}...`, `The nonce r is new every time: with the page's key "H" becomes ${c.data.first}... and then ${c.data.second}...`]],
      [['Lo stesso cifrato', 'The same ciphertext'], false, ['Quello è un cifrario deterministico, come Cesare. Qui il nonce cambia ogni volta.', 'That is a deterministic cipher, like Caesar. Here the nonce changes every time.']],
      [['Un errore', 'An error'], false, ['Nessun errore: si decifrano tutti e due, e danno lo stesso messaggio.', 'No error: both decrypt, and give the same message.']],
    ],
    { hide: 'b4' },
  ),
  light('b4', [
    'Lo schema è probabilistico e non rivela niente del testo; però è malleabile: si può cambiare il cifrato in modo sensato senza conoscere la chiave.',
    'The scheme is probabilistic and reveals nothing of the text; but it is malleable: the ciphertext can be changed meaningfully without knowing the key.',
  ]),
  light('b5', (c) => [
    `La codifica byte per byte è la parte giocattolo: ogni byte costa ${c.F.int(c.data.size)} byte di cifrato. I sistemi veri usano la cifratura ibrida (ECIES).`,
    `The byte-by-byte encoding is the toy part: every byte costs ${c.F.int(c.data.size)} bytes of ciphertext. Real systems use hybrid encryption (ECIES).`,
  ]),
  so([
    'Con la chiave pubblica e un nonce nuovo si somma al messaggio un punto segreto; solo la chiave privata sa ricostruirlo e toglierlo.',
    'With the public key and a fresh nonce a secret point is added to the message; only the private key can rebuild it and take it away.',
  ]),
);

const elgamalFormula = explain(
  ['Che cosa fa ogni chiave in ElGamal?', 'What does each key do in ElGamal?'],
  {
    pieces: {
      keys: { line: 0 },
      encode: { line: 1 },
      nonce: { line: 2 },
      encrypt: { line: 3 },
      decrypt: { line: 4 },
      shared: { line: 4, text: 'S = kC1 (= k·rG = r·kG = rK)' },
    },
    data: twice,
  },
  light('keys', [
    'Il proprietario sceglie k a caso e pubblica K = kG. Nello schema giocattolo k sta sotto 2^32: è la sua debolezza.',
    'The owner picks k at random and publishes K = kG. In the toy scheme k lies below 2^32: it is its weakness.',
  ]),
  light('encode', [
    'Ogni byte b diventa un punto, M = bG: si cifrano punti, non numeri.',
    'Every byte b becomes a point, M = bG: points are encrypted, not numbers.',
  ]),
  light(['nonce', 'encrypt'], [
    'Il mittente sceglie un nonce r nuovo, manda C1 = rG e somma al messaggio S = rK: C2 = M + S. S è la maschera usa e getta.',
    'The sender picks a fresh nonce r, sends C1 = rG and adds S = rK to the message: C2 = M + S. S is the one-time mask.',
  ]),
  pick(
    ['Chi può togliere la maschera S?', 'Who can remove the mask S?'],
    [
      [['Chi ha la chiave privata k', 'Whoever holds the private key k'], true, ['S = kC1: con k si ricava dal C1 ricevuto, perché k(rG) = r(kG).', 'S = kC1: with k it follows from the C1 received, because k(rG) = r(kG).']],
      [['Chiunque abbia K', 'Anyone with K'], false, ['K cifra, non decifra: da rG e kG non si ottiene rkG senza r o k.', 'K encrypts, it does not decrypt: rkG does not follow from rG and kG without r or k.']],
      [['Nessuno', 'Nobody'], false, ['Il destinatario sì: con k ricostruisce S.', 'The receiver can: with k they rebuild S.']],
    ],
    { hide: 'shared' },
  ),
  light(['decrypt', 'shared'], (c) => [
    `Il destinatario calcola S = kC1, toglie la maschera e ritrova b. Con la chiave della pagina "HH" cifrato torna "${c.data.back}".`,
    `The receiver computes S = kC1, removes the mask and finds b again. With the page's key "HH" encrypted comes back as "${c.data.back}".`,
  ]),
  so([
    'K e un nonce nuovo mettono la maschera, k la toglie: chiunque può cifrare per il proprietario, solo lui può leggere.',
    'K and a fresh nonce put the mask on, k takes it off: anyone can encrypt for the owner, only they can read.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.4 Il cifrario di Cesare
// ---------------------------------------------------------------------------

const caesarSection = explain(
  ['Come funziona il cifrario di Cesare?', 'How does the Caesar cipher work?'],
  { pieces: blocks(2) },
  light('b0', [
    'Ogni lettera si sposta di s posti nell\'alfabeto, ricominciando dopo la z. Cesare usava s = 3. La stessa chiave cifra e decifra, e la stessa lettera dà sempre la stessa lettera.',
    'Every letter moves s places along the alphabet, starting again after z. Caesar used s = 3. The same key encrypts and decrypts, and the same letter always gives the same letter.',
  ]),
  pick(
    ['Quante chiavi deve provare chi attacca Cesare?', 'How many keys must an attacker of Caesar try?'],
    [
      [['26, e una lascia il testo com\'è', '26, and one leaves the text as it is'], true, ['Gli spostamenti possibili sono 26, e s = 0 non cifra: provarli tutti è immediato.', 'There are 26 possible shifts, and s = 0 does not encrypt: trying them all is immediate.']],
      [['26!, una per ogni permutazione', '26!, one for every permutation'], false, ['Quelle sono le sostituzioni generali. Cesare usa solo i 26 spostamenti.', 'Those are general substitutions. Caesar uses only the 26 shifts.']],
      [['2^32', '2^32'], false, ['Quelle sono le chiavi dello schema giocattolo. Cesare ne ha 26.', 'Those are the keys of the toy scheme. Caesar has 26.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'Soprattutto, Cesare conserva la statistica della lingua: le frequenze delle lettere del cifrato sono quelle del testo, solo ruotate. È la debolezza che sfrutta l\'attacco statistico.',
    'Above all, Caesar keeps the statistics of the language: the letter frequencies of the ciphertext are those of the text, only rotated. It is the weakness the statistical attack exploits.',
  ]),
  so([
    'Sposta ogni lettera dello stesso numero di posti: 26 chiavi, e la forma delle frequenze della lingua resta visibile nel cifrato.',
    'It moves every letter by the same number of places: 26 keys, and the shape of the language\'s frequencies stays visible in the ciphertext.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.5 I due schemi a confronto
// ---------------------------------------------------------------------------

const compareSection = explain(
  ['Che cosa hanno in comune Cesare ed ElGamal?', 'What do Caesar and ElGamal have in common?'],
  { pieces: blocks(3) },
  light('b0', [
    'La tabella mette i due schemi uno accanto all\'altro: che chiavi usano, come cifrano, quanto è grande lo spazio delle chiavi e che statistica lascia il cifrato.',
    'The table puts the two schemes side by side: which keys they use, how they encrypt, how large the key space is and what statistics the ciphertext leaves.',
  ]),
  pick(
    ['Da dove viene la maschera sommata al testo in ElGamal?', 'Where does the mask added to the text come from in ElGamal?'],
    [
      [['Un punto casuale nuovo per ogni blocco', 'A fresh random point for every block'], true, ['S = rK cambia con il nonce: la struttura del testo non sopravvive.', 'S = rK changes with the nonce: the structure of the text does not survive.']],
      [['Dalla chiave, sempre uguale', 'From the key, always the same'], false, ['Quello è Cesare: la maschera è la chiave stessa, e la struttura del testo resta.', 'That is Caesar: the mask is the key itself, and the structure of the text remains.']],
      [['Dal messaggio stesso', 'From the message itself'], false, ['La maschera non dipende dal messaggio: viene dal nonce e dalla chiave pubblica.', 'The mask does not depend on the message: it comes from the nonce and the public key.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'Tutti e due sommano al testo un elemento di un gruppo e lo tolgono per decifrare. In Cesare è sempre la chiave; in ElGamal è un punto nuovo a ogni blocco.',
    'Both add an element of a group to the text and remove it to decrypt. In Caesar it is always the key; in ElGamal it is a new point at every block.',
  ]),
  light('b2', [
    'Sui byte del corpus il cifrato di Cesare fallisce tutti i test di uniformità, quello dello schema giocattolo li supera: circa 8 bit per byte, come il caso.',
    'On the bytes of the corpus the Caesar ciphertext fails every uniformity test, that of the toy scheme passes them: about 8 bits per byte, like chance.',
  ]),
  so([
    'Lo stesso gesto, sommare una maschera e toglierla; la differenza è che la maschera di Cesare non cambia mai, quella di ElGamal sempre.',
    'The same move, adding a mask and removing it; the difference is that Caesar\'s mask never changes, ElGamal\'s always does.',
  ]),
);

const SHIFTS = Object.freeze([0, hw.DEFAULT_SHIFT, 11, 20]);
const letterOf = (i) => hw.ALPHABET[((i % 26) + 26) % 26];

const frequencyFigure = (c) => {
  const q = hw.trainingFrequencies();
  const s = c.params.shift;
  const cipher = Array.from({ length: 26 }, (_, y) => q[(y - s + 26) % 26]);
  return {
    x0: -0.7,
    x1: 25.7,
    y0: 0,
    y1: 0.14,
    xTicks: [0, 4, 8, 12, 16, 20, 25],
    yTicks: [0, 0.05, 0.1],
    xFormat: (v) => letterOf(v),
    yFormat: (v) => `${c.F.int(100 * v)}%`,
    cells: cipher.map((f, y) => ({ x0: y - 0.38, x1: y + 0.38, y0: 0, y1: f, color: 1, alpha: 0.8, part: 'caesarStats', say: () => `${letterOf(y)}: ${percent(c, f)}` })),
    lines: [{ a: 1 / 26, b: 0, along: 'x', color: 0, width: 1.6, dashed: true, part: 'elgamalStats' }],
  };
};

const compareTable = explain(
  ['Che cosa distingue i due schemi, in pratica?', 'What sets the two schemes apart, in practice?'],
  {
    pieces: {
      caesar: { col: 1 },
      elgamal: { col: 2 },
      randomness: { row: 2 },
      stats: { row: 4 },
      caesarStats: { cell: [4, 1] },
      elgamalStats: { cell: [4, 2] },
      attack: { row: 6 },
    },
    params: { shift: hw.DEFAULT_SHIFT },
    controls: (c) => [slider('shift', SHIFTS, (v) => [`Chiave di Cesare: s = ${v}`, `Caesar key: s = ${v}`])(c)],
    data: (p) => {
      const q = hw.trainingFrequencies();
      const top = q.indexOf(Math.max(...q));
      return { shift: p.shift, top: letterOf(top), moved: letterOf(top + p.shift) };
    },
    figure: frequencyFigure,
    label: ['Le frequenze delle lettere del cifrato di Cesare con la chiave scelta, contro la riga piatta di un cifrato uniforme', 'The letter frequencies of the Caesar ciphertext with the chosen key, against the flat line of a uniform ciphertext'],
  },
  light('caesar', [
    'La colonna di Cesare: una chiave condivisa, la stessa per cifrare e decifrare, e nessun caso: stesso testo, stesso cifrato.',
    'The Caesar column: one shared key, the same to encrypt and decrypt, and no chance: same text, same ciphertext.',
  ]),
  light(['elgamal', 'randomness'], [
    'La colonna di ElGamal: la chiave pubblica cifra, la privata decifra, e il nonce cambia a ogni blocco. È la riga della casualità a fare la differenza.',
    'The ElGamal column: the public key encrypts, the private one decrypts, and the nonce changes at every block. The randomness row is what makes the difference.',
  ]),
  pick(
    ['Quale dei due lascia passare la statistica della lingua?', 'Which of the two lets the statistics of the language through?'],
    [
      [['Cesare', 'Caesar'], true, ['Ogni lettera diventa sempre la stessa lettera: le frequenze restano quelle dell\'inglese, solo spostate.', 'Every letter always becomes the same letter: the frequencies stay those of English, only shifted.']],
      [['ElGamal', 'ElGamal'], false, ['Il nonce nuovo a ogni blocco cancella la statistica: il cifrato sembra uniforme.', 'The fresh nonce at every block wipes out the statistics: the ciphertext looks uniform.']],
      [['Tutti e due', 'Both'], false, ['Solo Cesare: in ElGamal la maschera cambia sempre.', 'Only Caesar: in ElGamal the mask always changes.']],
    ],
    { hide: ['caesarStats', 'elgamalStats'] },
  ),
  light(['stats', 'caesarStats'], (c) => [
    `Le barre sono le frequenze delle lettere del cifrato di Cesare con s = ${c.data.shift}: quelle del corpus, spostate. La ${c.data.top}, la più frequente, diventa la ${c.data.moved}.`,
    `The bars are the letter frequencies of the Caesar ciphertext with s = ${c.data.shift}: those of the corpus, shifted. The ${c.data.top}, the most frequent, becomes the ${c.data.moved}.`,
  ]),
  move('shift', (p) => p.shift !== hw.DEFAULT_SHIFT, ['Provate un\'altra chiave.', 'Try another key.'], {
    after: (c) => [
      `Con s = ${c.data.shift} la forma resta la stessa, solo spostata: la ${c.data.top} diventa la ${c.data.moved}. Basta riconoscere la forma per trovare la chiave.`,
      `With s = ${c.data.shift} the shape stays the same, only shifted: the ${c.data.top} becomes the ${c.data.moved}. Recognizing the shape is enough to find the key.`,
    ],
  }),
  light('elgamalStats', [
    'Il cifrato di ElGamal è come la riga tratteggiata: ogni valore frequente quanto gli altri, e nessuna forma da riconoscere.',
    'The ElGamal ciphertext is like the dashed line: every value as frequent as the others, and no shape to recognize.',
  ]),
  light('attack', [
    'Per questo gli attacchi migliori sono diversi: la statistica contro Cesare, il logaritmo discreto nell\'intervallo ristretto contro lo schema giocattolo.',
    'That is why the best attacks differ: statistics against Caesar, the discrete logarithm in the restricted range against the toy scheme.',
  ]),
  so([
    'Il caso: Cesare usa sempre la stessa maschera e lascia passare la forma della lingua, ElGamal ne usa una nuova a ogni blocco e la cancella.',
    'Chance: Caesar always uses the same mask and lets the shape of the language through, ElGamal uses a new one at every block and wipes it out.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.6 Crittanalisi statistica di Cesare
// ---------------------------------------------------------------------------

/** The unicity distance with single letters: the key entropy over the redundancy of the letter model, with the cross-entropy measured on the test chapters. */
const unicity = once(() => {
  const q = language().q;
  const counts = hw.letterCounts(hw.letterIndices(hw.corpusText(hw.SPLIT.test)));
  const N = counts.reduce((s, v) => s + v, 0);
  const H = -counts.reduce((s, v, x) => s + v * Math.log2(q[x]), 0) / N;
  return { H, U: Math.log2(26) / (Math.log2(26) - H) };
});

const statsFacts = once(() => {
  const q = hw.trainingFrequencies();
  const at = (letter) => q[hw.ALPHABET.indexOf(letter)];
  return { e: at('e'), t: at('t'), z: at('z'), U: unicity().U };
});

const statsSection = explain(
  ['Come si riconosce la chiave giusta di Cesare?', 'How is the right Caesar key recognized?'],
  { pieces: blocks(8), data: statsFacts },
  light('b0', (c) => [
    `L'attaccante conosce l'algoritmo; il problema è riconoscere la chiave giusta, e lo dice la lingua: nel corpus la e vale ${percent(c, c.data.e)}, la t ${percent(c, c.data.t)}, la z ${percent(c, c.data.z)}.`,
    `The attacker knows the algorithm; the problem is recognizing the right key, and the language tells: in the corpus e is ${percent(c, c.data.e)}, t ${percent(c, c.data.t)}, z ${percent(c, c.data.z)}.`,
  ]),
  light('b1', [
    'Il modello della lingua si stima su Alice nel paese delle meraviglie, diviso in capitoli di stima, di validazione e di test: i successi si misurano su testo mai visto.',
    'The language model is estimated on Alice in Wonderland, split into chapters for estimation, validation and test: the successes are measured on unseen text.',
  ]),
  pick(
    ['Perché i quadrigrammi trovano la chiave con meno lettere?', 'Why do quadgrams find the key with fewer letters?'],
    [
      [['Sanno quali lettere stanno vicine', 'They know which letters go together'], true, ['Catturano la dipendenza fra lettere vicine: "th" è comune, "qz" no. Ogni lettera porta più informazione.', 'They capture the dependence between nearby letters: "th" is common, "qz" is not. Every letter carries more information.']],
      [['Sono più veloci', 'They are faster'], false, ['Non è la velocità: è quanta informazione estraggono da ogni lettera.', 'It is not speed: it is how much information they extract from every letter.']],
      [['Ignorano le lettere rare', 'They ignore rare letters'], false, ['Al contrario, le pesano tutte, insieme alle loro vicine.', 'On the contrary, they weigh them all, together with their neighbours.']],
    ],
    { hide: 'b4' },
  ),
  light('b4', [
    'I modelli a n-grammi catturano la dipendenza fra lettere vicine. Un corpus non li contiene mai tutti, e le probabilità si smussano verso il modello più semplice.',
    'n-gram models capture the dependence between nearby letters. A corpus never contains them all, and the probabilities are smoothed towards the simpler model.',
  ]),
  light('b5', (c) => [
    `La distanza di unicità è la lunghezza oltre cui resta una sola chiave plausibile: con le lettere singole circa ${c.F.num(c.data.U, 1)} lettere, con gli n-grammi meno.`,
    `The unicity distance is the length beyond which only one key stays plausible: with single letters about ${c.F.num(c.data.U, 1)} letters, with n-grams fewer.`,
  ]),
  light('b7', [
    'Il metodo sbaglia con testi troppo corti, con testi che non somigliano al modello, e fra spostamenti che danno distribuzioni simili.',
    'The method fails with texts that are too short, with texts unlike the model, and between shifts that give similar distributions.',
  ]),
  so([
    'Con la statistica della lingua: la chiave giusta è quella che rende il testo decifrato più simile all\'inglese, e bastano poche lettere.',
    'With the statistics of the language: the right key is the one that makes the decrypted text most like English, and a few letters are enough.',
  ]),
);

const LETTER_COUNTS = Object.freeze([1, 3, 10, 20]);

const posteriorAt = byKey((count) => {
  const text = hw.caesar(hw.DEFAULT_MESSAGE, hw.DEFAULT_SHIFT);
  const letters = hw.letterIndices(text).slice(0, count);
  const a = { letters, counts: hw.letterCounts(letters), words: [] };
  const posterior = hw.posteriorOf(hw.shiftScores('unigram', a, language()));
  const best = posterior.indexOf(Math.max(...posterior));
  return { count, posterior, best, right: posterior[hw.DEFAULT_SHIFT], start: text.replace(/[^a-z]/gi, '').slice(0, count) };
});

const posteriorFigure = (c) => {
  const { posterior } = c.data;
  return {
    x0: -0.7,
    x1: 25.7,
    y0: 0,
    y1: 1.05,
    xTicks: [0, 5, 10, 15, 20, 25],
    yTicks: [0, 0.5, 1],
    yFormat: (v) => c.F.num(v, 1),
    xName: 's',
    cells: posterior.map((v, s) => ({ x0: s - 0.38, x1: s + 0.38, y0: 0, y1: v, color: s === hw.DEFAULT_SHIFT ? 1 : 0, alpha: 0.8, part: 'ml', say: () => `s = ${s}: ${c.F.num(v, 3)}` })),
  };
};

const statsFormula = explain(
  ['Quante lettere servono per trovare la chiave?', 'How many letters are needed to find the key?'],
  {
    pieces: {
      ml: { line: 0 },
      chi2: { line: 1 },
      ngrams: { line: 2 },
      entropy: { line: 3 },
      unicity: { line: 4 },
    },
    params: { letters: LETTER_COUNTS[0] },
    controls: (c) => [slider('letters', LETTER_COUNTS, (v, F) => [`Lettere lette: ${F.int(v)}`, `Letters read: ${F.int(v)}`])(c)],
    data: (p) => ({ ...posteriorAt(p.letters), U: unicity().U }),
    figure: posteriorFigure,
    label: ['Quanto è probabile ognuna delle 26 chiavi dopo le prime lettere del cifrato, con la chiave giusta in rosso', 'How likely each of the 26 keys is after the first letters of the ciphertext, with the right key in red'],
  },
  tell((c) => [
    `Il messaggio della pagina cifrato con s = ${hw.DEFAULT_SHIFT}. Le barre dicono quanto è probabile ognuna delle 26 chiavi dopo le prime lettere: ora ${c.F.int(c.data.count)}, "${c.data.start}".`,
    `The page's message encrypted with s = ${hw.DEFAULT_SHIFT}. The bars say how likely each of the 26 keys is after the first letters: now ${c.F.int(c.data.count)}, "${c.data.start}".`,
  ]),
  light('ml', [
    'La massima verosimiglianza sceglie la chiave che rende il testo decifrato più probabile secondo le frequenze delle lettere del corpus.',
    'Maximum likelihood picks the key that makes the decrypted text most probable under the letter frequencies of the corpus.',
  ]),
  pick(
    ['Con una lettera sola, vince la chiave giusta?', 'With a single letter, does the right key win?'],
    [
      [['Quasi mai', 'Hardly ever'], true, (c) => [`Una lettera dice poco: qui vince s = ${posteriorAt(1).best}, e la chiave giusta ha ${c.F.num(posteriorAt(1).right, 3)}.`, `One letter says little: here s = ${posteriorAt(1).best} wins, and the right key has ${c.F.num(posteriorAt(1).right, 3)}.`]],
      [['Sempre', 'Always'], false, ['Con una lettera ogni chiave che la manda in una lettera comune è plausibile.', 'With one letter every key that sends it to a common letter is plausible.']],
      [['Mai', 'Never'], false, ['Qualche volta sì, per caso: più spesso di 1 su 26, ma non molto.', 'Sometimes, by chance: more often than 1 in 26, but not much.']],
    ],
  ),
  move('letters', (p) => p.letters >= LETTER_COUNTS.at(-1), (c) => [`Portate le lettere a ${c.F.int(LETTER_COUNTS.at(-1))}.`, `Bring the letters to ${c.F.int(LETTER_COUNTS.at(-1))}.`], {
    after: (c) => [
      `Con ${c.F.int(c.data.count)} lettere la chiave ${hw.DEFAULT_SHIFT} ha probabilità ${c.F.num(c.data.right, 3)}: le altre sono sparite.`,
      `With ${c.F.int(c.data.count)} letters key ${hw.DEFAULT_SHIFT} has probability ${c.F.num(c.data.right, 3)}: the others have vanished.`,
    ],
  }),
  light(['entropy', 'unicity'], (c) => [
    `L'entropia incrociata H misura i bit per lettera del modello; la ridondanza D = log2 26 - H dà la distanza di unicità: con le lettere singole circa ${c.F.num(c.data.U, 1)} lettere.`,
    `The cross-entropy H measures the model's bits per letter; the redundancy D = log2 26 - H gives the unicity distance: with single letters about ${c.F.num(c.data.U, 1)} letters.`,
  ]),
  light('ngrams', [
    'Con le coppie e le quaterne di lettere ne bastano meno: i modelli a n-grammi sanno anche quali lettere stanno vicine.',
    'With pairs and quadruples of letters fewer are needed: n-gram models also know which letters go together.',
  ]),
  so([
    'Poche: con le frequenze delle lettere una decina, con gli n-grammi meno. Ogni lettera in più toglie plausibilità alle chiavi sbagliate.',
    'A few: with letter frequencies about ten, with n-grams fewer. Every extra letter takes plausibility away from the wrong keys.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.7 Attacchi allo spazio delle chiavi ristretto
// ---------------------------------------------------------------------------

const ROOT = 2 ** (hw.KEY_BITS / 2);

const attacksSection = explain(
  ['Come si trova una chiave scelta fra poche?', 'How is a key chosen among few found?'],
  { pieces: blocks(6) },
  light('b0', [
    'Lo schema giocattolo tiene la curva vera e restringe solo le chiavi: k fra 1 e 2^32 - 1. Riconoscere la chiave giusta è banale; il problema è quante sono.',
    'The toy scheme keeps the real curve and only restricts the keys: k between 1 and 2^32 - 1. Recognizing the right key is trivial; the problem is how many there are.',
  ]),
  light('b2', (c) => [
    `Gli attacchi a radice quadrata ritrovano la chiave della pagina in un numero di passi dell'ordine di √N = ${c.F.int(ROOT)}; provarle tutte richiederebbe ore.`,
    `The square-root attacks recover the page's key in a number of steps of the order of √N = ${c.F.int(ROOT)}; trying them all would take hours.`,
  ]),
  pick(
    ['Una chiave di 256 bit ottenuta da un seme di 32 bit è sicura?', 'Is a 256-bit key obtained from a 32-bit seed secure?'],
    [
      [['No: conta il seme', 'No: the seed is what counts'], true, ['Lo spazio vero delle chiavi è quello del generatore: 2^32 semi danno 2^32 chiavi, anche se lunghe.', 'The true key space is that of the generator: 2^32 seeds give 2^32 keys, however long.']],
      [['Sì: conta la lunghezza', 'Yes: length is what counts'], false, ['Una chiave lunga non serve se è generata male: wallet veri sono stati svuotati così.', 'A long key is useless if it is badly generated: real wallets were emptied this way.']],
      [['Dipende dalla curva', 'It depends on the curve'], false, ['La curva può essere perfetta: l\'attacco sfrutta il generatore, non la curva.', 'The curve can be perfect: the attack exploits the generator, not the curve.']],
    ],
    { hide: 'b5' },
  ),
  light('b5', [
    'Profanity (2022) e Milk Sad (2023): chiavi di 256 bit nate da semi di 32 bit, e wallet svuotati. Lo spazio vero è l\'entropia del generatore.',
    'Profanity (2022) and Milk Sad (2023): 256-bit keys born from 32-bit seeds, and emptied wallets. The true space is the entropy of the generator.',
  ]),
  light('b4', [
    'Contro una chiave vera lo stesso approccio fallisce: secp256k1 non ha le strutture che permettono attacchi più veloci, e restano solo quelli generici, √n.',
    'Against a real key the same approach fails: secp256k1 lacks the structures that allow faster attacks, and only the generic ones remain, √n.',
  ]),
  so([
    'Con attacchi che costano la radice del numero di chiavi: con poche chiavi bastano secondi, con 2^256 non bastano miliardi di anni.',
    'With attacks that cost the square root of the number of keys: with few keys seconds are enough, with 2^256 billions of years are not.',
  ]),
);

const BITS = Object.freeze([32, 64, 128, 256]);
const SPEED = 1e9;
const YEAR = 365.25 * 24 * 3600;
const yearsFor = (operations) => operations / SPEED / YEAR;

const costFigure = (c) => {
  const bits = c.params.bits;
  const log = Math.log10;
  const span = [0, 256];
  const line = (half) => span.map((b) => [b, (half ? b / 2 : b) * log(2)]);
  return {
    x0: 0,
    x1: 256,
    y0: 0,
    y1: 80,
    xTicks: [0, 64, 128, 192, 256],
    yTicks: [0, 20, 40, 60, 80],
    yFormat: (v) => (v === 0 ? '1' : `10^${v}`),
    xName: 'bit',
    lines: [
      { a: log(SPEED * YEAR), b: 0, along: 'x', color: 6, width: 1, dashed: true },
      { a: bits, b: 0, along: 'y', color: 6, width: 1, dashed: true },
    ],
    curves: [
      { points: line(false), color: 1, width: 2, part: 'exhaustive' },
      { points: line(true), color: 0, width: 2, part: 'bsgs' },
      { points: line(true), color: 4, width: 1.4, dashed: true, part: 'kangaroo' },
    ],
    markers: [
      { x: bits, y: bits * log(2), color: 1, radius: 5, part: 'exhaustive', say: () => `2^${bits}` },
      { x: bits, y: (bits / 2) * log(2), color: 0, radius: 5, part: 'bsgs', say: () => `2^${bits / 2}` },
    ],
    texts: [{ x: 4, y: log(SPEED * YEAR), text: inLang(c, ['un anno a 10^9 al secondo', 'a year at 10^9 per second']), color: 6, dy: -6 }],
  };
};

const attacksFormula = explain(
  ['Quanto costa trovare una chiave di b bit?', 'How much does finding a b-bit key cost?'],
  {
    pieces: {
      exhaustive: { line: 0 },
      bsgs: { lines: [1, 2, 3, 4] },
      kangaroo: { lines: [5, 6] },
    },
    params: { bits: hw.KEY_BITS },
    controls: (c) => [slider('bits', BITS, (v) => [`Chiave di ${v} bit`, `A ${v}-bit key`])(c)],
    data: (p) => ({ bits: p.bits, years: yearsFor(2 ** (p.bits / 2)) }),
    figure: costFigure,
    label: ['Le operazioni per trovare una chiave di b bit, su una scala di potenze di 10: provando tutte le chiavi e con gli attacchi a radice quadrata', 'The operations to find a b-bit key, on a scale of powers of 10: trying every key and with the square-root attacks'],
  },
  tell([
    'Le operazioni per trovare una chiave di b bit, in potenze di 10: in rosso provando tutte le chiavi, in blu con gli attacchi a radice quadrata. La tratteggiata è un anno di calcolo.',
    'The operations to find a b-bit key, in powers of 10: in red trying every key, in blue with the square-root attacks. The dashed line is a year of computing.',
  ]),
  light('exhaustive', [
    'La ricerca esaustiva prova k = 1, 2, 3, ... e confronta kG con K: tempo proporzionale al numero di chiavi, 2^b, e quasi niente memoria.',
    'Exhaustive search tries k = 1, 2, 3, ... and compares kG with K: time proportional to the number of keys, 2^b, and almost no memory.',
  ]),
  light('bsgs', [
    'Baby-step giant-step scrive k = im + j: memorizza √N passi piccoli, poi fa passi grandi finché ne trova uno in tabella. Tempo e memoria √N.',
    'Baby-step giant-step writes k = im + j: it stores √N small steps, then takes big steps until one is in the table. Time and memory √N.',
  ]),
  pick(
    ['Che cosa ha in più il canguro di Pollard?', 'What does Pollard\'s kangaroo add?'],
    [
      [['Pochissima memoria', 'Very little memory'], true, ['Stesso tempo, √N, ma senza tabella: due branchi saltano finché atterrano sullo stesso punto.', 'Same time, √N, but no table: two herds jump until they land on the same point.']],
      [['È più veloce di √N', 'It is faster than √N'], false, ['Il tempo è lo stesso, √N: cambia la memoria.', 'The time is the same, √N: the memory changes.']],
      [['Trova la chiave al primo salto', 'It finds the key at the first jump'], false, ['Servono circa √N salti, come per gli altri attacchi a radice.', 'It takes about √N jumps, like the other square-root attacks.']],
    ],
  ),
  light('kangaroo', [
    'Un branco domestico parte da un punto noto, uno selvatico da K; i salti sono pseudo-casuali, e quando i due atterrano sullo stesso punto si ricava k.',
    'A tame herd starts from a known point, a wild one from K; the jumps are pseudo-random, and when the two land on the same point k follows.',
  ]),
  move('bits', (p) => p.bits >= BITS.at(-1), ['Portate la chiave a 256 bit.', 'Bring the key to 256 bits.'], {
    after: (c) => [
      `Con 256 bit anche gli attacchi a radice servono 2^128 operazioni: a un miliardo al secondo, circa ${c.F.sig(c.data.years, 1)} anni.`,
      `With 256 bits even the square-root attacks need 2^128 operations: at a billion per second, about ${c.F.sig(c.data.years, 1)} years.`,
    ],
  }),
  so([
    'Provandole tutte 2^b, con gli attacchi a radice 2^(b/2): poco per 32 bit, troppo per 256.',
    'Trying them all 2^b, with the square-root attacks 2^(b/2): little for 32 bits, too much for 256.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.8 Debolezze dello spazio delle chiavi e debolezze di progetto
// ---------------------------------------------------------------------------

/** The flawed variant with one nonce for every byte, on two letters: the two C1 are equal, and C2_2 - C2_1 gives the distance between the bytes. */
const reuse = once(() => {
  const text = 'Hi';
  const { blocks: b } = hw.toyScheme(hw.DEFAULT_KEY, { nonces: () => hw.REUSED_NONCE }).encrypt(text);
  const attack = hw.nonceReuseAttack(b);
  return { text, same: attack.sameC1, gap: attack.diffs[1] };
});

const weakSection = explain(
  ['Quali debolezze si correggono con una chiave più lunga?', 'Which weaknesses are fixed by a longer key?'],
  { pieces: blocks(2) },
  light('b0', [
    'La tabella elenca le debolezze dello schema giocattolo: da dove vengono e che cosa permettono a chi attacca.',
    'The table lists the weaknesses of the toy scheme: where they come from and what they let an attacker do.',
  ]),
  pick(
    ['Quale sparisce con una chiave di dimensione piena?', 'Which one disappears with a full-size key?'],
    [
      [['Lo spazio delle chiavi ristretto', 'The restricted key space'], true, ['È l\'unica che dipende dalla lunghezza della chiave: con 2^256 chiavi gli attacchi a radice non bastano più.', 'It is the only one that depends on the key length: with 2^256 keys the square-root attacks are no longer enough.']],
      [['Il nonce riusato', 'The reused nonce'], false, ['Quello è un errore di progetto: resta anche con una chiave lunghissima.', 'That is a design error: it stays even with a very long key.']],
      [['La malleabilità', 'Malleability'], false, ['È una proprietà dello schema, non della chiave: si corregge nel progetto.', 'It is a property of the scheme, not of the key: it is fixed in the design.']],
    ],
    { hide: 'b1' },
  ),
  light('b1', [
    'Solo la prima sparisce con una chiave piena; le altre si correggono nel progetto: nonce sempre nuovi, cifratura ibrida autenticata, controllo dei punti ricevuti.',
    'Only the first disappears with a full key; the others are fixed in the design: always fresh nonces, authenticated hybrid encryption, checks on the points received.',
  ]),
  so([
    'Solo quella dello spazio ristretto; le debolezze di progetto restano finché non si cambia lo schema.',
    'Only the restricted space one; the design weaknesses stay until the scheme is changed.',
  ]),
);

const weakTable = explain(
  ['Che cosa rischia chi usa questo schema?', 'What does whoever uses this scheme risk?'],
  {
    pieces: {
      keys: { row: 0 },
      reuse: { row: 1 },
      reuseEffect: { cell: [1, 2] },
      predictable: { row: 2 },
      malleable: { row: 3 },
      auth: { row: 4 },
      origin: { col: 1 },
    },
    data: reuse,
  },
  light('keys', [
    'La prima riga è la debolezza voluta: lo spazio delle chiavi ristretto, che gli attacchi a radice risolvono in circa 2^16 operazioni.',
    'The first row is the intended weakness: the restricted key space, which the square-root attacks solve in about 2^16 operations.',
  ]),
  light(['reuse', 'reuseEffect'], (c) => [
    `Con un nonce solo per tutti i byte, "${c.data.text}" cifrato dà due C1 ${c.data.same ? 'uguali' : 'diversi'}, e C2_2 - C2_1 rivela ${c.F.int(c.data.gap)}, la distanza fra le due lettere: un Cesare sui byte.`,
    `With one nonce for every byte, "${c.data.text}" encrypted gives two ${c.data.same ? 'equal' : 'different'} C1, and C2_2 - C2_1 reveals ${c.F.int(c.data.gap)}, the distance between the two letters: a Caesar cipher on bytes.`,
  ]),
  pick(
    ['Quale resta anche con una chiave di 256 bit?', 'Which remains even with a 256-bit key?'],
    [
      [['Il nonce riusato', 'The reused nonce'], true, ['Non dipende dalla chiave: le differenze fra i byte si leggono comunque, senza conoscere k.', 'It does not depend on the key: the differences between the bytes are read anyway, without knowing k.']],
      [['Lo spazio ristretto', 'The restricted space'], false, ['Quella sparisce proprio con una chiave piena.', 'That one disappears precisely with a full key.']],
      [['Nessuna', 'None'], false, ['Le debolezze di progetto restano tutte: la chiave lunga non le tocca.', 'The design weaknesses all remain: the long key does not touch them.']],
    ],
  ),
  light('origin', [
    'La colonna dell\'origine separa lo spazio delle chiavi dal progetto e dall\'uso: le debolezze di progetto non dipendono dalla lunghezza della chiave.',
    'The origin column separates the key space from design and usage: design weaknesses do not depend on the key length.',
  ]),
  light(['malleable', 'auth'], [
    'Malleabilità e assenza di autenticazione: si può alterare il cifrato, e nessuno sa chi l\'ha mandato. Le corregge la cifratura ibrida autenticata.',
    'Malleability and no authentication: the ciphertext can be altered, and nobody knows who sent it. Authenticated hybrid encryption fixes them.',
  ]),
  so([
    'Che si legga senza la chiave, se il nonce si ripete o si indovina, e che si alteri senza che nessuno se ne accorga.',
    'That it is read without the key, if the nonce repeats or is guessed, and that it is altered without anyone noticing.',
  ]),
);

// ---------------------------------------------------------------------------
// 1.9 La statistica dietro ai test
// ---------------------------------------------------------------------------

/** The training chapters against the test chapters, letter by letter: a significant but small difference. */
const homogeneity = once(() => {
  const counts = (names) => hw.letterCounts(hw.letterIndices(hw.corpusText(names)));
  const a = counts(hw.SPLIT.training);
  const b = counts(hw.SPLIT.test);
  const share = (v) => {
    const total = v.reduce((s, x) => s + x, 0);
    return v.map((x) => x / total);
  };
  const [pa, pb] = [share(a), share(b)];
  const test = hw.independenceTest([a, b]);
  return { p: test.pValue, v: test.cramerV, tvd: pa.reduce((s, x, i) => s + Math.abs(x - pb[i]), 0) / 2 };
});

const testsSection = explain(
  ['Che cosa dice un p-value, e che cosa no?', 'What does a p-value say, and what does it not?'],
  { pieces: blocks(3), data: homogeneity },
  tell([
    'Un test confronta i dati con un\'ipotesi H0, per esempio che i byte del cifrato siano uniformi, e misura quanto se ne allontanano.',
    'A test compares the data with a hypothesis H0, for example that the bytes of the ciphertext are uniform, and measures how far they stray from it.',
  ]),
  pick(
    ['Un p-value grande dimostra che H0 è vera?', 'Does a large p-value prove that H0 is true?'],
    [
      [['No: i dati non la contraddicono', 'No: the data do not contradict it'], true, ['Dice solo che un risultato così è comune se H0 è vera: non esclude che sia falsa.', 'It only says that such a result is common if H0 is true: it does not rule out that it is false.']],
      [['Sì', 'Yes'], false, ['Un test non dimostra mai H0: può solo trovare dati che la contraddicono.', 'A test never proves H0: it can only find data that contradict it.']],
      [['Dimostra che è falsa', 'It proves it false'], false, ['Al contrario: è un p-value piccolo a far rifiutare H0.', 'The opposite: it is a small p-value that makes H0 rejected.']],
    ],
    { hide: 'b0' },
  ),
  light('b0', [
    'Il p-value è la probabilità, se H0 è vera, di un risultato almeno così estremo; sotto 0,05 si rifiuta H0. Un p-value grande non la dimostra.',
    'The p-value is the probability, if H0 is true, of a result at least as extreme; below 0.05 H0 is rejected. A large p-value does not prove it.',
  ]),
  light('b2', (c) => [
    `Con tanti dati anche differenze minime diventano significative: i capitoli di stima e di test differiscono con p = ${c.F.sig(c.data.p, 2)}, ma di poco: V = ${c.F.num(c.data.v, 3)}.`,
    `With many data even tiny differences become significant: the estimation and test chapters differ with p = ${c.F.sig(c.data.p, 2)}, but only a little: V = ${c.F.num(c.data.v, 3)}.`,
  ]),
  so([
    'Quanto i dati sarebbero strani se H0 fosse vera; non quanto è grande la differenza, né che H0 sia vera.',
    'How strange the data would be if H0 were true; not how large the difference is, nor that H0 is true.',
  ]),
);

const TRIALS = 20;
const HITS = Object.freeze([0, 1, 3, 10]);
const Z = 1.959963984540054;

const intervalsAt = byKey((hits) => {
  const rate = hits / TRIALS;
  const half = Z * Math.sqrt((rate * (1 - rate)) / TRIALS);
  return { hits, rate, wald: [rate - half, rate + half], wilson: hw.wilsonInterval(rate, TRIALS) };
});

const intervalFigure = (c) => {
  const { rate, wald, wilson } = c.data;
  return {
    x0: -0.42,
    x1: 1.05,
    y0: 0.3,
    y1: 2.7,
    xTicks: [0, 0.25, 0.5, 0.75, 1],
    yTicks: [],
    xFormat: (v) => c.F.num(v, 2),
    lines: [{ a: 0, b: 0, along: 'y', color: 6, width: 1, dashed: true }],
    curves: [
      { points: [[wald[0], 1], [wald[1], 1]], color: 6, width: 3 },
      { points: [[wilson[0], 2], [wilson[1], 2]], color: 0, width: 3, part: 'wilson' },
    ],
    markers: [
      { x: rate, y: 1, color: 6, radius: 5, say: () => `[${c.F.num(wald[0], 3)}; ${c.F.num(wald[1], 3)}]` },
      { x: rate, y: 2, color: 0, radius: 5, part: 'wilson', say: () => `[${c.F.num(wilson[0], 3)}; ${c.F.num(wilson[1], 3)}]` },
    ],
    texts: [
      { x: -0.4, y: 1, text: inLang(c, ['manuale', 'textbook']), color: 6, dx: 0, dy: 4 },
      { x: -0.4, y: 2, text: 'Wilson', color: 0, dx: 0, dy: 4, part: 'wilson' },
    ],
  };
};

const testsFormula = explain(
  ['Quale intervallo usare per una proporzione?', 'Which interval to use for a proportion?'],
  {
    pieces: { fit: { line: 0 }, homogeneity: { line: 1 }, wilson: { line: 2 } },
    params: { hits: 3 },
    controls: (c) => [slider('hits', HITS, (v, F) => [`Successi: ${F.int(v)} su ${F.int(TRIALS)}`, `Successes: ${F.int(v)} out of ${F.int(TRIALS)}`])(c)],
    data: (p) => intervalsAt(p.hits),
    figure: intervalFigure,
    label: ['L\'intervallo al 95% per una proporzione su 20 prove: la formula da manuale in grigio e quello di Wilson in blu', 'The 95% interval for a proportion over 20 trials: the textbook formula in grey and Wilson\'s in blue'],
  },
  light('fit', [
    'La bontà di adattamento confronta conteggi osservati e attesi: se l\'ipotesi è vera, χ² segue circa la legge χ² con k - 1 gradi di libertà.',
    'Goodness of fit compares observed and expected counts: if the hypothesis is true, χ² roughly follows the χ² law with k - 1 degrees of freedom.',
  ]),
  light('homogeneity', [
    'L\'omogeneità usa la stessa statistica su una tabella, per esempio capitoli per lettere; la V di Cramér dice quanto è grande la differenza.',
    'Homogeneity uses the same statistic on a table, for example chapters by letters; Cramér\'s V says how large the difference is.',
  ]),
  tell((c) => [
    `Il grafico: l'intervallo al 95% per una proporzione con ${c.F.int(c.data.hits)} successi su ${c.F.int(TRIALS)} prove. In grigio la formula da manuale, in blu Wilson.`,
    `The chart: the 95% interval for a proportion with ${c.F.int(c.data.hits)} successes out of ${c.F.int(TRIALS)} trials. In grey the textbook formula, in blue Wilson.`,
  ]),
  pick(
    ['Con 0 successi su 20, che cosa dà la formula da manuale?', 'With 0 successes out of 20, what does the textbook formula give?'],
    [
      [['Un intervallo largo zero', 'An interval of zero width'], true, ['Con p̂ = 0 la radice vale 0: come se fosse certo che la proporzione è 0.', 'With p̂ = 0 the square root is 0: as if it were certain that the proportion is 0.']],
      [['Un intervallo fino a 0,16', 'An interval up to 0.16'], false, ['Quello è Wilson, che resta ragionevole anche a 0 successi.', 'That is Wilson, which stays sensible even at 0 successes.']],
      [['Nessun intervallo', 'No interval'], false, ['Un intervallo lo dà, ma è un punto solo: [0; 0].', 'It does give one, but it is a single point: [0; 0].']],
    ],
  ),
  move('hits', (p) => p.hits <= 1, ['Portate i successi a 0 o a 1.', 'Bring the successes to 0 or 1.'], {
    after: (c) => [
      `Con ${c.F.int(c.data.hits)} successi la formula da manuale dà [${c.F.num(c.data.wald[0], 3)}; ${c.F.num(c.data.wald[1], 3)}]: un punto, o un limite sotto zero. Wilson dà [${c.F.num(c.data.wilson[0], 3)}; ${c.F.num(c.data.wilson[1], 3)}].`,
      `With ${c.F.int(c.data.hits)} successes the textbook formula gives [${c.F.num(c.data.wald[0], 3)}; ${c.F.num(c.data.wald[1], 3)}]: a point, or a limit below zero. Wilson gives [${c.F.num(c.data.wilson[0], 3)}; ${c.F.num(c.data.wilson[1], 3)}].`,
    ],
  }),
  light('wilson', [
    'Wilson resta dentro [0, 1] e funziona anche vicino agli estremi: per questo la pagina lo usa per le percentuali di successo.',
    'Wilson stays inside [0, 1] and works near the ends too: that is why the page uses it for the success rates.',
  ]),
  so([
    'Wilson: la formula da manuale si rompe vicino a 0 e a 1, proprio dove cadono le percentuali di un attacco quasi sempre giusto o quasi sempre sbagliato.',
    'Wilson: the textbook formula breaks near 0 and 1, exactly where the rates of an attack that is almost always right or almost always wrong fall.',
  ]),
);

// ---------------------------------------------------------------------------
// Le guide della pagina
// ---------------------------------------------------------------------------

export const GUIDES = Object.freeze({
  'th-curves': curvesSection,
  'th-curves/formula-1': curvesFormula,
  'th-ecdlp': ecdlpSection,
  'th-elgamal': elgamalSection,
  'th-elgamal/formula-1': elgamalFormula,
  'th-caesar': caesarSection,
  'th-compare': compareSection,
  'th-compare/table-1': compareTable,
  'th-stats': statsSection,
  'th-stats/formula-1': statsFormula,
  'th-attacks': attacksSection,
  'th-attacks/formula-1': attacksFormula,
  'th-weak': weakSection,
  'th-weak/table-1': weakTable,
  'th-tests': testsSection,
  'th-tests/formula-1': testsFormula,
});

export default GUIDES;
