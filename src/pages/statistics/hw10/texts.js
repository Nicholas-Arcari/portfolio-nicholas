// src/pages/statistics/hw10/texts.js
// I testi dell'Homework #10 in italiano e in inglese, per la pagina del sito
// e per il programma scaricabile. Finche' la consegna non arriva sono quelli
// dello scheletro: la struttura della pagina, la prova del generatore, le
// verifiche e i segnaposto delle sezioni. Ogni numero arriva dagli argomenti
// (i calcoli) o dalle costanti della libreria: nessuna frase contiene un
// risultato scritto a mano.
import { DEFAULT_SEED, MIN_EXPECTED, SIGNIFICANCE } from './homework10.js';
import { pParts } from './view.js';

/**
 * The assignment as the professor wrote it, in English, block by block
 * ({ type: 'title' | 'p' | 'list' | 'link', ... }): empty until it arrives.
 */
export const originalAssignment = () => [];

/** Number formatting of one language: decimal and thousands separators, the "not available" marker, the multiplication sign. */
function formatters(decimal, thousands, na, times) {
  const local = (s) => (decimal === '.' ? s : s.replace('.', decimal));
  const missing = (v) => v === null || v === undefined || Number.isNaN(v);
  const group = (digits) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
  const num = (v, digits = 3) => {
    if (missing(v)) return na;
    if (v === Infinity) return '∞';
    if (v === -Infinity) return '-∞';
    const [whole, part] = Math.abs(v).toFixed(digits).split('.');
    const negative = v < 0 && Math.abs(v) >= 0.5 * 10 ** -digits;
    return `${negative ? '-' : ''}${group(whole)}${part ? `${decimal}${part}` : ''}`;
  };
  return {
    decimal,
    na,
    times,
    int: (v) => (missing(v) ? na : `${v < 0 ? '-' : ''}${group(String(Math.round(Math.abs(Number(v)))))}`),
    num,
    pct: (v, digits = 1) => (missing(v) ? na : `${local((100 * v).toFixed(digits))}%`),
    // a p-value: four decimals down to 0.001, then a power of ten, also below 10^-300 where p itself is 0
    p: (p, log10p = Math.log10(p)) => {
      if (missing(p) && missing(log10p)) return na;
      if (p >= 0.001) return local(p.toFixed(4));
      const { m, e } = pParts(p, log10p);
      return `${local(m.toFixed(2))} ${times} 10^${e}`;
    },
    plain: (v) => (missing(v) ? na : local(String(v))),
  };
}

const FORMULAS = 'z = (x̄ - μ) / (σ / √n)\nχ² = Σ (O_j - E_j)² / E_j\nE_j = n p_j';

// ---------------------------------------------------------------------------
// ITALIANO
// ---------------------------------------------------------------------------

const IT = formatters(',', '.', 'n/d', '×');
const verdictIt = (p) => (p < SIGNIFICANCE ? 'ipotesi rifiutata' : 'ipotesi non rifiutata');

const it = {
  fmt: IT,
  ui: {
    index: 'Indice',
    indexTitle: `Indice dell'homework`,
    close: 'Chiudi',
    backToTop: 'Torna su',
    computing: 'Calcolo in corso...',
    language: 'Lingua',
  },
  sections: {
    assignment: '0. La consegna',
    task: '1. TASK',
    generator: '1.1 Il generatore alla prova',
    checks: '1.2 Verifiche',
    tests: '2. Riepilogo dei test statistici',
    history: '3. Contesto storico',
    conclusion: '4. Conclusioni',
  },
  assignment: {
    intro: [
      `La consegna dell'Homework #10 non è ancora arrivata. La pagina ne ha già la struttura, la stessa degli altri homework: la consegna con il suo testo originale, le sezioni del compito con gli esempi interattivi, il riepilogo dei test statistici, il contesto storico e le conclusioni. Si riempirà seguendo l'ordine del testo del professore.`,
    ],
    originalTitle: 'Il testo originale della consegna',
    originalNote: `Com'è stato assegnato, in inglese.`,
    missing: 'Il testo arriverà con la consegna.',
  },
  task: {
    intro: [
      'Le sezioni del compito arriveranno con la consegna. Intanto la pagina mette alla prova gli strumenti che userà: il generatore dei numeri casuali, un grafico interattivo, i test di ipotesi e le verifiche dei calcoli.',
    ],
  },
  generator: {
    intro: [
      `I numeri casuali della pagina vengono da xoshiro128** (Blackman e Vigna, 2018), che riceve lo stato iniziale da SplitMix64, come dall'Homework #3 in poi: con lo stesso seme, ${DEFAULT_SEED}, escono sempre gli stessi valori, e chiunque può rifare i conti. Un valore uniforme su (0, 1) usa 53 bit casuali; due valori uniformi ne danno due normali, indipendenti, con il metodo di Box e Muller (1958).`,
      `Prima di usarlo per il compito lo si prova su un campione, con due test. Il primo riguarda la media: la varianza σ² della legge è nota, quindi z segue la legge normale standard, in modo esatto per i valori normali e con ottima approssimazione per la media di almeno cento valori uniformi. Il secondo riguarda la forma: divide i valori in classi e confronta i conteggi osservati O_j con quelli attesi E_j, dove p_j è la probabilità della classe. Le classi vicine si uniscono finché ognuna attende almeno ${MIN_EXPECTED} valori, e i gradi di libertà sono le classi rimaste meno una.`,
    ],
    formulas: FORMULAS,
    chartTitle: (s) => `${IT.int(s.n)} ${s.law === 'uniform' ? 'valori uniformi su (0, 1)' : 'valori normali standard'} in ${s.counts.length} classi: le frequenze osservate e quelle attese`,
    note: `In verticale, la quota del campione che cade in ogni classe; la curva è la densità della legge per la larghezza di una classe. "Avvia" aggiunge i valori nell'ordine del generatore: barre e curva crescono insieme, e in proporzione si avvicinano.`,
    readout: (s, law) =>
      `Media ${IT.num(s.mean, 4)} (attesa ${IT.num(law.mean, 4)}), varianza ${IT.num(s.variance, 4)} (attesa ${IT.num(law.variance, 4)}). La media: z = ${IT.num(s.meanTest.z, 3)}, p-value ${IT.p(s.meanTest.p, s.meanTest.log10p)}, ${verdictIt(s.meanTest.p)}. La forma: χ² = ${IT.num(s.shapeTest.X2, 3)} con ${s.shapeTest.df} gradi di libertà, p-value ${IT.p(s.shapeTest.p, s.shapeTest.log10p)}, ${verdictIt(s.shapeTest.p)}.`,
    after: `Anche un generatore perfetto ogni tanto fallisce un test: al livello ${IT.pct(SIGNIFICANCE, 0)} ognuno dei due rifiuta in media un campione su ${IT.int(1 / SIGNIFICANCE)}, e con il pulsante "Nuovo campione" prima o poi succede. Il sospetto nasce se i rifiuti sono molti di più. Spostando il cursore il campione si allunga o si accorcia, ma i suoi primi valori restano gli stessi.`,
  },
  controls: {
    law: 'Legge dei valori',
    laws: { uniform: 'Uniforme su (0, 1)', normal: 'Normale standard' },
    size: (n) => `Dimensione del campione: n = ${IT.int(n)}`,
    newSample: 'Nuovo campione',
  },
  legends: { observed: 'Frequenze osservate', expected: 'Frequenze attese' },
  tips: {
    bar: ({ from, to, count, total, n, expected }) => {
      let range = `Da ${IT.plain(from)} a ${IT.plain(to)}`;
      if (from === null) range = `Sotto ${IT.plain(to)}`;
      else if (to === null) range = `Da ${IT.plain(from)} in su`;
      const share = total < n ? `${IT.int(count)} dei primi ${IT.int(total)} valori` : `${IT.int(count)} ${count === 1 ? 'valore' : 'valori'} su ${IT.int(n)} (${IT.pct(count / n, 2)})`;
      return `${range}: ${share}${expected !== null ? `; attesi ${IT.num(expected, 1)}` : ''}`;
    },
  },
  checks: {
    intro: 'I calcoli di questa pagina sono controllati contro riferimenti indipendenti: i due generatori contro il loro codice C; il flusso della pagina, il metodo di Box e Muller e i due campioni contro una riscrittura in Python, con le medie e le varianze calcolate in frazioni esatte; i test contro SciPy 1.17.1; le leggi contro mpmath, con 40 cifre. Le verifiche si rifanno ora, nel vostro browser.',
    summary: (ok, total) => `${ok} verifiche superate su ${total}`,
    details: (n) => `Le ${n} verifiche, una per una`,
    cols: { check: 'Verifica', expected: 'Atteso', actual: 'Ottenuto', result: 'Esito' },
    groups: { generator: 'Il generatore', sample: 'I campioni della 1.1', laws: 'Le leggi dei test' },
    ok: 'superata',
    failed: 'fallita',
  },
  tests: {
    intro: `I test di ipotesi della pagina, al livello ${IT.pct(SIGNIFICANCE, 0)}. Per ora sono i due del generatore, sul campione scelto nella 1.1; quelli del compito arriveranno con la consegna. L'ultima colonna dice che cosa aspettarsi: "accettare" quando l'ipotesi è vera per costruzione, e un rifiuto è allora un errore di prima specie, che capita 1 volta su ${IT.int(1 / SIGNIFICANCE)}.`,
    cols: { subject: 'Che cosa', hypothesis: 'Ipotesi nulla', statistic: 'Statistica', p: 'p-value', verdict: `Al ${IT.pct(SIGNIFICANCE, 0)}`, expected: 'Atteso' },
    verdicts: { reject: 'rifiutata', accept: 'non rifiutata' },
    expected: { accept: 'accettare', reject: 'rifiutare' },
    rows: {
      mean: { subject: 'La media del campione (1.1)', hypothesis: 'la media è quella della legge' },
      shape: { subject: 'La forma del campione (1.1)', hypothesis: 'i valori seguono la legge' },
    },
    statistic: { z: (v) => `z = ${v}`, X2: (v, df) => `χ²(${df}) = ${v}` },
  },
  history: {
    intro: ['Il contesto storico delle idee del compito arriverà con la consegna.'],
  },
  conclusion: {
    paras: ['Le conclusioni arriveranno con il compito.'],
  },
  download: {
    title: 'Scarica il codice',
    text: `Il programma completo in HTML, CSS e JavaScript, senza dipendenze, in italiano e in inglese: dopo aver estratto l'archivio si apre con un doppio clic su index.html, anche offline. Con node homework10.js stampa nel terminale le verifiche e la prova del generatore; --law, --n e --seed cambiano il campione.`,
    contents: 'Contenuto: index.html, style.css, homework10.js (calcoli, grafici e riga di comando), app.js (interfaccia e testi), README.txt.',
    zip: 'Scarica homework10',
    online: 'Apri il programma online',
  },
  standalone: {
    subtitle: 'In preparazione: la consegna non è ancora arrivata.',
    course: 'Statistics, laurea magistrale in Cybersecurity, Sapienza Università di Roma',
    online: 'Versione online',
  },
};

// ---------------------------------------------------------------------------
// ENGLISH
// ---------------------------------------------------------------------------

const EN = formatters('.', ',', 'n/a', '×');
const verdictEn = (p) => (p < SIGNIFICANCE ? 'hypothesis rejected' : 'hypothesis not rejected');

const en = {
  fmt: EN,
  ui: {
    index: 'Contents',
    indexTitle: 'Homework contents',
    close: 'Close',
    backToTop: 'Back to top',
    computing: 'Computing...',
    language: 'Language',
  },
  sections: {
    assignment: '0. The assignment',
    task: '1. TASK',
    generator: '1.1 The generator put to the test',
    checks: '1.2 Checks',
    tests: '2. Summary of the statistical tests',
    history: '3. Historical context',
    conclusion: '4. Conclusions',
  },
  assignment: {
    intro: [
      "The assignment of Homework #10 has not arrived yet. The page already has its structure, the same as the other homework: the assignment with its original text, the sections of the task with their interactive examples, the summary of the statistical tests, the historical context and the conclusions. It will be filled following the order of the professor's text.",
    ],
    originalTitle: 'The original text of the assignment',
    originalNote: 'As it was assigned, in English.',
    missing: 'The text will come with the assignment.',
  },
  task: {
    intro: [
      'The sections of the task will come with the assignment. Meanwhile the page puts to the test the tools it will use: the random number generator, an interactive chart, the hypothesis tests and the checks of the computations.',
    ],
  },
  generator: {
    intro: [
      `The random numbers of the page come from xoshiro128** (Blackman and Vigna, 2018), which takes its initial state from SplitMix64, as from Homework #3 on: with the same seed, ${DEFAULT_SEED}, the same values always come out, and anyone can repeat the computations. A uniform value on (0, 1) uses 53 random bits; two uniform values give two normal ones, independent, with the method of Box and Muller (1958).`,
      `Before it is used for the task it is tried on a sample, with two tests. The first is about the mean: the variance σ² of the law is known, so z follows the standard normal law, exactly for the normal values and with an excellent approximation for the mean of at least a hundred uniform values. The second is about the shape: it divides the values into classes and compares the observed counts O_j with the expected ones E_j, where p_j is the probability of the class. Neighbouring classes are joined until each expects at least ${MIN_EXPECTED} values, and the degrees of freedom are the classes left minus one.`,
    ],
    formulas: FORMULAS,
    chartTitle: (s) => `${EN.int(s.n)} ${s.law === 'uniform' ? 'uniform values on (0, 1)' : 'standard normal values'} in ${s.counts.length} classes: the observed frequencies and the expected ones`,
    note: 'Vertically, the share of the sample that falls in each class; the curve is the density of the law times the width of a class. "Play" adds the values in the order of the generator: bars and curve grow together, and in proportion they get closer.',
    readout: (s, law) =>
      `Mean ${EN.num(s.mean, 4)} (expected ${EN.num(law.mean, 4)}), variance ${EN.num(s.variance, 4)} (expected ${EN.num(law.variance, 4)}). The mean: z = ${EN.num(s.meanTest.z, 3)}, p-value ${EN.p(s.meanTest.p, s.meanTest.log10p)}, ${verdictEn(s.meanTest.p)}. The shape: χ² = ${EN.num(s.shapeTest.X2, 3)} with ${s.shapeTest.df} degrees of freedom, p-value ${EN.p(s.shapeTest.p, s.shapeTest.log10p)}, ${verdictEn(s.shapeTest.p)}.`,
    after: `Even a perfect generator fails a test now and then: at the level ${EN.pct(SIGNIFICANCE, 0)} each of the two rejects on average one sample in ${EN.int(1 / SIGNIFICANCE)}, and with the button "New sample" sooner or later it happens. Suspicion arises if the rejections are many more. Moving the slider makes the sample longer or shorter, but its first values stay the same.`,
  },
  controls: {
    law: 'Law of the values',
    laws: { uniform: 'Uniform on (0, 1)', normal: 'Standard normal' },
    size: (n) => `Size of the sample: n = ${EN.int(n)}`,
    newSample: 'New sample',
  },
  legends: { observed: 'Observed frequencies', expected: 'Expected frequencies' },
  tips: {
    bar: ({ from, to, count, total, n, expected }) => {
      let range = `From ${EN.plain(from)} to ${EN.plain(to)}`;
      if (from === null) range = `Below ${EN.plain(to)}`;
      else if (to === null) range = `From ${EN.plain(from)} up`;
      const share = total < n ? `${EN.int(count)} of the first ${EN.int(total)} values` : `${EN.int(count)} ${count === 1 ? 'value' : 'values'} out of ${EN.int(n)} (${EN.pct(count / n, 2)})`;
      return `${range}: ${share}${expected !== null ? `; expected ${EN.num(expected, 1)}` : ''}`;
    },
  },
  checks: {
    intro: 'The computations of this page are checked against independent references: the two generators against their C code; the stream of the page, the method of Box and Muller and the two samples against a port to Python, with the means and the variances computed in exact fractions; the tests against SciPy 1.17.1; the laws against mpmath, with 40 digits. The checks are repeated now, in your browser.',
    summary: (ok, total) => `${ok} of ${total} checks passed`,
    details: (n) => `The ${n} checks, one by one`,
    cols: { check: 'Check', expected: 'Expected', actual: 'Obtained', result: 'Result' },
    groups: { generator: 'The generator', sample: 'The samples of 1.1', laws: 'The laws of the tests' },
    ok: 'passed',
    failed: 'failed',
  },
  tests: {
    intro: `The hypothesis tests of the page, at the level ${EN.pct(SIGNIFICANCE, 0)}. For now they are the two of the generator, on the sample chosen in 1.1; those of the task will come with the assignment. The last column says what to expect: "accept" when the hypothesis is true by construction, and a rejection is then an error of the first kind, which happens 1 time in ${EN.int(1 / SIGNIFICANCE)}.`,
    cols: { subject: 'What', hypothesis: 'Null hypothesis', statistic: 'Statistic', p: 'p-value', verdict: `At ${EN.pct(SIGNIFICANCE, 0)}`, expected: 'Expected' },
    verdicts: { reject: 'rejected', accept: 'not rejected' },
    expected: { accept: 'accept', reject: 'reject' },
    rows: {
      mean: { subject: 'The mean of the sample (1.1)', hypothesis: 'the mean is the one of the law' },
      shape: { subject: 'The shape of the sample (1.1)', hypothesis: 'the values follow the law' },
    },
    statistic: { z: (v) => `z = ${v}`, X2: (v, df) => `χ²(${df}) = ${v}` },
  },
  history: {
    intro: ['The historical context of the ideas of the task will come with the assignment.'],
  },
  conclusion: {
    paras: ['The conclusions will come with the task.'],
  },
  download: {
    title: 'Download the code',
    text: 'The complete program in HTML, CSS and JavaScript, with no dependencies, in Italian and English: after extracting the archive it opens with a double click on index.html, even offline. With node homework10.js it prints the checks and the test of the generator in the terminal; --law, --n and --seed change the sample.',
    contents: 'Contents: index.html, style.css, homework10.js (computations, charts and command line), app.js (interface and texts), README.txt.',
    zip: 'Download homework10',
    online: 'Open the program online',
  },
  standalone: {
    subtitle: 'In preparation: the assignment has not arrived yet.',
    course: 'Statistics, MSc in Cybersecurity, Sapienza University of Rome',
    online: 'Online version',
  },
};

export const HW10_TEXTS = { it, en };
