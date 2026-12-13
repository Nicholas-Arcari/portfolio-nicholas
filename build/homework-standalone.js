// build/homework-standalone.js
// I programmi scaricabili degli homework di Statistics, generati a ogni build
// dagli stessi sorgenti delle pagine del sito: se cambia il codice, cambia
// anche il download, e i due non possono raccontare cose diverse.
//
// Per ogni homework il risultato e' una cartella con index.html, style.css,
// la libreria (homework1.js, homework2.js, ...), app.js, package.json e
// README.txt, pubblicata cosi' com'e' (la versione online) e in uno zip (il
// download). I sorgenti sono moduli ES, che un browser non carica da
// file://: qui diventano script classici, che si aprono con un doppio clic.
// La conversione e' volutamente minima e conserva il codice riga per riga,
// commenti compresi, perche' il file scaricato deve restare leggibile:
//   import * as x from './m.js'     ->  const x = <modulo>;
//   import { a, b as c } from ...   ->  const { a, b: c } = <modulo>;
//   export const / function(*) ...  ->  dichiarazione, restituita alla fine
// Qualunque altra forma di import o export ferma la build invece di produrre
// un programma rotto.
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const STATISTICS = fileURLToPath(new URL('../src/pages/statistics/', import.meta.url));
const OUTPUT = 'downloads/statistics';
const STATIC_FILES = ['index.html', 'style.css', 'README.txt'];

/**
 * Gli homework con un programma scaricabile. `number` da' il nome della
 * cartella (homework1, homework2a, ...) e dell'indirizzo della pagina
 * (homework-1, homework-2a, ...), `name` il titolo; `library` e' il file dei
 * calcoli, che diventa lo script globale `global`; `inner` sono i moduli che
 * la libreria importa e che finiscono dentro di lei, ognuno dopo quelli di
 * cui ha bisogno: quelli comuni a piu' homework (shared/canvas.js per la tela
 * e l'etichetta, shared/barCharts.js per le barre e le mappe degli Homework #1
 * e #2, shared/pathsAnimation.js per i percorsi degli Homework #3 e #4,
 * shared/axes.js e shared/plane.js per il piano dell'Homework #10) e i
 * suoi dati (i parametri della consegna, la lista di parole di BIP-39, il
 * corpus, NSL-KDD, gli SMS, il laboratorio, le due serie). `ui`
 * sono i moduli dell'interfaccia comuni a piu' homework, uniti ad app.js
 * prima di view.js: il kit dei grafici interattivi (chartkit), nell'ordine
 * in cui dipendono l'uno dall'altro. `guides: true` dice che l'homework ha le
 * guide dei suoi grafici (guides.js), che nel programma stanno fra view.js e
 * texts.js.
 * `published: false` tiene un programma fuori dal sito pubblicato: la build
 * lo genera comunque (cosi' una conversione rotta la ferma subito) ma non
 * lo scrive in dist; per provarlo lo servono vite dev e vite preview. Serve
 * a preparare lo scheletro di un homework prima della consegna.
 */
// il kit dei grafici interattivi, nell'ordine in cui i moduli dipendono l'uno dall'altro
const CHARTKIT = [
  'kitView.js', 'kitEl.js', 'kitTracks.js', 'kitMorph.js', 'kitScreen.js', 'kitFamilies.js', 'kitPaint.js', 'kitGestures.js', 'kitChart.js',
  'kitPlugins.js', 'kitMarks.js', 'kitSketch.js', 'kitPlayer.js', 'kitSpec.js', 'kitLabels.js', 'kitNumbers.js', 'kitGlue.js', 'kitSteps.js',
  'kitRead.js', 'kitRecipes.js', 'kitControls.js', 'kitCard.js', 'kitGuide.js', 'kitPoint.js', 'kitReveal.js', 'kitSource.js', 'kitDom.js', 'kitPage.js',
  'kitRuns.js',
].map((file) => `../chartkit/${file}`);
// il foglio di stile del kit, aggiunto in fondo allo style.css di ogni programma
const CHARTKIT_CSS = '../chartkit/kitGuide.css';

export const HOMEWORKS = [
  {
    number: '1',
    name: 'Homework #1 - Exercise 1',
    source: 'hw1',
    library: 'homework1.js',
    global: 'Homework1',
    inner: ['../shared/canvas.js', '../shared/barCharts.js', 'task.js'],
    ui: CHARTKIT,
    guides: true,
    contents: 'Computations: toy curve, point addition, scalar multiplication, statistics,\n * animation and command line (node homework1.js [k] [p]).',
    description: 'Homework #1 - Exercise 1 - Statistics: from a private key to a public key with elliptic-curve scalar multiplication, as in Ethereum.',
  },
  {
    number: '2',
    name: 'Homework #1 - Exercise 2',
    source: 'hw2',
    library: 'homework2.js',
    global: 'Homework2',
    inner: ['../shared/canvas.js', '../shared/barCharts.js', 'wordlist.js'],
    ui: CHARTKIT,
    guides: true,
    contents: 'The wallet pipeline (BIP-39, BIP-32, BIP-44, secp256k1, Keccak-256, EIP-55),\n * the official test vectors, statistics and command line (node homework2.js [options]).',
    description: 'Homework #1 - Exercise 2 - Statistics: from a wallet seed to an Ethereum address, with BIP-39, BIP-32, BIP-44, secp256k1, Keccak-256 and EIP-55.',
  },
  {
    number: '2a',
    name: 'Homework #2',
    source: 'hw2a',
    library: 'homework2a.js',
    global: 'Homework2a',
    inner: ['../shared/canvas.js', '../shared/barCharts.js', 'corpus.js'],
    ui: CHARTKIT,
    guides: true,
    contents: 'Computations: the toy EC-ElGamal scheme on secp256k1, the Caesar cipher, the corpus and its language models,\n * the statistical attack, the attacks on the private key, statistics and command line (node homework2a.js [options]).',
    description: 'Homework #2 - Statistics: a toy elliptic-curve scheme and the Caesar cipher, with statistical cryptanalysis and attacks.',
  },
  {
    number: '3',
    name: 'Homework #3',
    source: 'hw3',
    library: 'homework3.js',
    global: 'Homework3',
    inner: ['../shared/canvas.js', '../shared/pathsAnimation.js'],
    ui: CHARTKIT,
    guides: true,
    contents: 'Computations: xoshiro128** and SplitMix64, the m attackers of the Bernoulli and Rademacher models, the exact laws,\n * distances from the normal, hypothesis tests, charts, the animation and command line (node homework3.js [options]).',
    description: 'Homework #3 - Statistics: the penetration score of m attackers on n systems, the law of large numbers and the central limit theorem.',
  },
  {
    number: '4',
    name: 'Homework #4',
    source: 'hw4',
    library: 'homework4.js',
    global: 'Homework4',
    inner: ['../shared/canvas.js', '../shared/pathsAnimation.js'],
    ui: CHARTKIT,
    guides: true,
    contents: 'Computations: the recurrences of Knuth and Welford, xoshiro128** and SplitMix64, the four laws of the scores,\n * the m hackers, the sampling mean and variance, hypothesis tests, charts, the animation and command line (node homework4.js [options]).',
    description: 'Homework #4 - Statistics: Welford\'s recurrence formulas, and the sampling mean and variance of m hackers on n systems.',
  },
  {
    number: '5',
    name: 'Homework #5',
    source: 'hw5',
    library: 'homework5.js',
    global: 'Homework5',
    inner: ['../shared/canvas.js'],
    ui: CHARTKIT,
    guides: true,
    contents: 'Computations: five quadrature rules, the normal CDF, its table, quantiles and tails, Riemann, Darboux and Lebesgue sums,\n * a formula reader, Monte Carlo, xoshiro128** and SplitMix64, Box-Muller, hypothesis tests, charts and command line (node homework5.js [options]).',
    description: 'Homework #5 - Statistics: the distribution function of the normal law by numerical integration, and the Riemann and Lebesgue integrals computed numerically.',
  },
  {
    number: '6',
    name: 'Homework #6',
    source: 'hw6',
    library: 'homework6.js',
    global: 'Homework6',
    inner: ['../shared/canvas.js', 'nslkdd.js'],
    ui: CHARTKIT,
    guides: true,
    contents: 'Data and computations: the 22,544 connections of NSL-KDD (KDDTest+), contingency tables, marginal, conditional and expected frequencies,\n * chi-square, G, Fisher, Yates, residuals, Cramer\'s V, permutation and Cochran-Mantel-Haenszel tests, xoshiro128** and SplitMix64,\n * charts with labels and toggling legends, and command line (node homework6.js [options]).',
    description: 'Homework #6 - Statistics: statistical independence, the contingency table and the chi-square test on real security data (NSL-KDD), and association against causation.',
  },
  {
    number: '7',
    name: 'Homework #7',
    source: 'hw7',
    library: 'homework7.js',
    global: 'Homework7',
    inner: ['../shared/canvas.js', 'smsspam.js', 'nslkdd.js'],
    ui: CHARTKIT,
    guides: true,
    contents: 'Data and computations: the SMS Spam Collection (5,574 SMS) and four columns plus the source bytes of NSL-KDD (KDDTest+), the four kinds of convergence\n * with their counterexamples, exact Kolmogorov distances, Berry-Esseen, Slutsky, the delta method, Glivenko-Cantelli and the MLE, sqrt(n) and alarms in bursts,\n * heavy tails, conditional probability, Bayes on alarms, a Bayesian network, Wald\'s sequential test, Beta posteriors on a grid, coverage of intervals,\n * naive Bayes filters, Bernstein-von Mises, birthday collisions, xoshiro128** and SplitMix64, charts with labels and toggling legends,\n * and command line (node homework7.js [options]).',
    description: 'Homework #7 - Statistics: the modes of convergence and the role of sqrt(n); conditional probability, Bayes\' theorem and statistical inference.',
  },
  {
    number: '8',
    name: 'Homework #8',
    source: 'hw8',
    library: 'homework8.js',
    global: 'Homework8',
    inner: ['../shared/canvas.js', 'nslkdd.js'],
    ui: CHARTKIT,
    guides: true,
    contents: 'Data and computations: 14 numerical columns of NSL-KDD (KDDTest+), Anscombe\'s quartet and Galton\'s heights, covariance and r with compensated\n * two-pass sums, Welford and the plain sums, the exact check of r^2 = byx bxy with BigInt, Spearman and Kendall (Knight), the exact density of r\n * (Fisher, Hotelling) and Fisher\'s z, the t tests, the least squares functional and its level curves, regression towards the mean,\n * correlation power analysis on simulated AES traces, xoshiro128** and SplitMix64, charts with labels and toggling legends,\n * the points to drag, and command line (node homework8.js [options]).',
    description: 'Homework #8 - Statistics: correlation and regression, the least squares functional, the two regression lines and r as the geometric mean of the regression coefficients.',
  },
  {
    number: '9',
    name: 'Homework #9',
    source: 'hw9',
    library: 'homework9.js',
    global: 'Homework9',
    inner: ['../shared/canvas.js', '../hw8/nslkdd.js', 'lab.js'],
    ui: CHARTKIT,
    guides: true,
    contents: 'Data and computations: the connection arrivals of the laboratory of the thesis (Zeek conn.log of twenty benign hosts and of nmap -T4 and -T1),\n * 14 numerical columns of NSL-KDD (KDDTest+), Anscombe\'s quartet and Galton\'s heights; the Poisson process by exponential gaps, by a Poisson count\n * with uniform times and by a Bernoulli grid, its repetitions, superposition and thinning; Kolmogorov\'s exact law (Durbin\'s matrix), Lilliefors by\n * simulation, Ljung-Box, the index of dispersion and the chi-square fit; Cauchy-Schwarz, Lagrange and Cauchy-Binet in exact arithmetic, the law of r\n * under independence, Young, Hölder with its dual vectors, Minkowski and the power means, a linear detector and its worst l^p attacks; least squares polynomials by Householder QR on the centred x, orthogonal\n * polynomials, R^2 and r^2 with the partial correlation, the F test, exact rational checks with BigInt, condition numbers; xoshiro128** and\n * SplitMix64, charts with labels and toggling legends, the points to drag, and command line (node homework9.js [options]).',
    description: 'Homework #9 - Statistics: the Poisson process, simulated and tested, with the laws of its gaps and arrival times proved, on simulated and real arrivals; regression with a parabola, R^2 and when it equals r^2.',
  },
  {
    number: '10',
    name: 'Homework #10',
    source: 'hw10',
    library: 'homework10.js',
    global: 'Homework10',
    inner: ['../shared/canvas.js', '../shared/axes.js', '../shared/plane.js', 'series.js'],
    ui: CHARTKIT,
    guides: true,
    contents: 'Data and computations: two real daily series of 730 days (the sources that probed port 22 of the DShield sensors, the price of Ethereum); Brownian\n * motion as the limit of the random walk and of the Poisson process, geometric Brownian motion and the Ornstein-Uhlenbeck process with their exact\n * steps and laws, the strong error of Euler-Maruyama and Milstein in closed form, estimates and the Dickey-Fuller test with its simulated law;\n * the multinomial against independent Poisson counts, their exact total variation and the bounds of Le Cam, Barbour and Hall; Markov, Chebyshev,\n * Cantelli, Chernoff and Gauss on discrete and continuous laws, the thresholds of an alarm; Kolmogorov\'s exact law, Ljung-Box and the chi-square;\n * xoshiro128** and SplitMix64, charts with labels and toggling legends, the handles to drag, and command line (node homework10.js [options]).',
    description: 'Homework #10 - Statistics: geometric Brownian motion and the Ornstein-Uhlenbeck process, the Poisson law as the limit of the multinomial, Markov\'s and Chebyshev\'s inequalities.',
  },
];

export const folderOf = (hw) => `homework${hw.number}`;

/** The programs that are generated but not published yet. */
export const UNPUBLISHED = HOMEWORKS.filter((hw) => hw.published === false);

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.zip': 'application/zip',
};

const read = (hw, file) => readFileSync(path.join(STATISTICS, hw.source, file), 'utf8');

/** I moduli dell'interfaccia di un homework, che app.js contiene in quest'ordine: ognuno usa solo quelli che lo precedono. */
const interfaceFiles = (hw) => [...(hw.ui || []), 'view.js', ...(hw.guides ? ['guides.js'] : []), 'texts.js'];

/** Il nome con cui ogni modulo e' visibile agli altri nel programma generato (per nome del file: gli import si risolvono cosi'). */
function modules(hw) {
  const names = { [hw.library]: hw.global };
  for (const file of [...hw.inner, ...interfaceFiles(hw)]) names[path.basename(file)] = `${path.basename(file, '.js')}$`;
  return names;
}

function moduleName(hw, specifier, file) {
  const name = modules(hw)[path.basename(specifier)];
  if (!name) throw new Error(`homework-standalone: ${file} importa ${specifier}, che il programma scaricabile non contiene`);
  // i moduli dell'interfaccia si eseguono uno dopo l'altro: chi ne usa uno deve venire dopo di lui
  const order = interfaceFiles(hw).map((f) => path.basename(f));
  const at = order.indexOf(path.basename(file));
  if (at >= 0 && order.indexOf(path.basename(specifier)) >= at) throw new Error(`homework-standalone: ${file} usa ${specifier}, che nel programma scaricabile viene dopo`);
  return name;
}

/** One ES module as a function body: its imports as local constants, its exports as a list. */
function convert(hw, file) {
  const exported = [];
  const lines = read(hw, file).split('\n').map((line) => {
    let m = line.match(/^import \* as (\w+) from '([^']+)';$/);
    if (m) return `const ${m[1]} = ${moduleName(hw, m[2], file)};`;
    m = line.match(/^import \{ ([^}]+) \} from '([^']+)';$/);
    if (m) {
      const names = m[1].split(',').map((n) => n.trim().replace(/\s+as\s+/, ': '));
      return `const { ${names.join(', ')} } = ${moduleName(hw, m[2], file)};`;
    }
    if (/^import\b/.test(line)) throw new Error(`homework-standalone: ${file}: import non supportato: ${line}`);
    m = line.match(/^export (const|let|function\*?|class) (\w+)/);
    if (m) {
      exported.push(m[2]);
      return line.slice('export '.length);
    }
    if (/^export\b/.test(line)) throw new Error(`homework-standalone: ${file}: export non supportato: ${line}`);
    return line;
  });
  return { body: lines.join('\n').trimEnd(), exported };
}

/** A module as a variable holding what it exports: var view$ = (function () { ... })(); */
function moduleScript(hw, file) {
  const { body, exported } = convert(hw, file);
  return [`var ${modules(hw)[path.basename(file)]} = (function () {`, "'use strict';", '', body, '', `return { ${exported.join(', ')} };`, '})();'].join('\n');
}

const banner = (hw, what) => `/*
 * ${hw.name} - Statistics - Nicholas Arcari
 * Sapienza University of Rome, MSc in Cybersecurity
 *
 * ${what}
 *
 * Generated from the sources of the online page,
 * https://nicholas-arcari.github.io/portfolio-nicholas/#/statistics/homework-${hw.number}
 */
`;

// package.json accanto ai file: dice a Node che la libreria e' CommonJS anche
// se la cartella finisce dentro un progetto con "type": "module", cosi'
// require('./homeworkN.js') restituisce la libreria e npm start la esegue.
const packageJson = (hw) => ({
  name: `${folderOf(hw)}-statistics`,
  version: '1.0.0',
  private: true,
  description: hw.description,
  author: 'Nicholas Arcari',
  type: 'commonjs',
  main: hw.library,
  scripts: { start: `node ${hw.library}` },
  engines: { node: '>=14' },
});

/** The library: the computations, usable from index.html and from Node, with its inner modules inside. */
function libraryScript(hw) {
  const { body, exported } = convert(hw, hw.library);
  return [
    banner(hw, hw.contents),
    `var ${hw.global} = (function () {`,
    "'use strict';",
    '',
    ...hw.inner.map((file) => `${moduleScript(hw, file)}\n`),
    body,
    '',
    `return { ${exported.join(', ')} };`,
    '})();',
    '',
    read(hw, 'standalone/cli.js').replace(/^\/\* global [^*]*\*\/\n/, ''),
  ].join('\n');
}

/** app.js: the modules of the interface (interfaceFiles: the kit of the interactive charts, view.js, the guides and the texts) and the interface itself, in one classic script. */
function appScript(hw) {
  const parts = interfaceFiles(hw).map((file) => moduleScript(hw, file));
  const app = convert(hw, 'standalone/app.js');
  return [
    banner(hw, `Interface and texts (Italian and English). Needs ${hw.library}, loaded first.`),
    '(function () {',
    "'use strict';",
    '',
    ...parts.map((m) => `${m}\n`),
    '(function () {',
    "'use strict';",
    '',
    app.body,
    '})();',
    '})();',
    '',
  ].join('\n');
}

/** Every file of the program of one homework: name -> content. */
export function standaloneFiles(hw) {
  const files = {};
  for (const name of STATIC_FILES) files[name] = read(hw, `standalone/${name}`);
  files['style.css'] = `${files['style.css'].trimEnd()}\n\n${read(hw, CHARTKIT_CSS)}`;
  files[hw.library] = libraryScript(hw);
  files['app.js'] = appScript(hw);
  files['package.json'] = `${JSON.stringify(packageJson(hw), null, 2)}\n`;
  return files;
}

// --- ZIP ---------------------------------------------------------------------

let crcTable = null;
function crc32(data) {
  if (typeof zlib.crc32 === 'function') return zlib.crc32(data);
  if (!crcTable) {
    crcTable = Array.from({ length: 256 }, (_, n) => {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      return c >>> 0;
    });
  }
  let crc = 0xffffffff;
  for (const byte of data) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** Date of the newest source file, so that the same sources give the same zip. */
function sourceDate(hw) {
  const sources = [hw.library, ...hw.inner, ...interfaceFiles(hw), CHARTKIT_CSS, 'standalone/app.js', 'standalone/cli.js', ...STATIC_FILES.map((f) => `standalone/${f}`)];
  return new Date(Math.max(...sources.map((f) => statSync(path.join(STATISTICS, hw.source, f)).mtimeMs)));
}

/** A zip archive (deflate) with every file inside the folder of the homework (homework1/, ...). */
export function zipFiles(hw, files, date = sourceDate(hw)) {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const local = [];
  const central = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const data = Buffer.from(content, 'utf8');
    const packed = zlib.deflateRawSync(data, { level: 9 });
    const fileName = Buffer.from(`${folderOf(hw)}/${name}`, 'utf8');
    const crc = crc32(data);

    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0); // local file header
    header.writeUInt16LE(20, 4); // version needed: 2.0
    header.writeUInt16LE(0x0800, 6); // file names in UTF-8
    header.writeUInt16LE(8, 8); // deflate
    header.writeUInt16LE(time, 10);
    header.writeUInt16LE(day, 12);
    header.writeUInt32LE(crc, 14);
    header.writeUInt32LE(packed.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(fileName.length, 26);
    header.writeUInt16LE(0, 28);
    local.push(header, fileName, packed);

    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0); // central directory header
    entry.writeUInt16LE((3 << 8) | 20, 4); // made by: Unix, 2.0
    entry.writeUInt16LE(20, 6);
    entry.writeUInt16LE(0x0800, 8);
    entry.writeUInt16LE(8, 10);
    entry.writeUInt16LE(time, 12);
    entry.writeUInt16LE(day, 14);
    entry.writeUInt32LE(crc, 16);
    entry.writeUInt32LE(packed.length, 20);
    entry.writeUInt32LE(data.length, 24);
    entry.writeUInt16LE(fileName.length, 28);
    entry.writeUInt16LE(0, 30); // extra field
    entry.writeUInt16LE(0, 32); // comment
    entry.writeUInt16LE(0, 34); // disk
    entry.writeUInt16LE(0, 36); // internal attributes
    entry.writeUInt32LE((0o100644 << 16) >>> 0, 38); // regular file, rw-r--r--
    entry.writeUInt32LE(offset, 42);
    central.push(entry, fileName);

    offset += header.length + fileName.length + packed.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); // end of central directory
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...local, directory, end]);
}

// --- Plugin di Vite -------------------------------------------------------

/** Serves `programs`, as folders and as zips, from a server of Vite: made again from the sources at every request. */
function serve(server, programs) {
  server.middlewares.use((req, res, next) => {
    const prefix = `${server.config.base}${OUTPUT}/`;
    const url = (req.url || '').split('?')[0];
    if (!url.startsWith(prefix)) return next();
    const rest = url.slice(prefix.length);
    const hw = programs.find((h) => rest === `${folderOf(h)}.zip` || rest.startsWith(`${folderOf(h)}/`));
    if (!hw) return next();
    try {
      const files = standaloneFiles(hw);
      let name = null;
      let body = null;
      if (rest === `${folderOf(hw)}.zip`) {
        name = rest;
        body = zipFiles(hw, files);
      } else {
        name = rest.slice(folderOf(hw).length + 1) || 'index.html';
        if (!Object.hasOwn(files, name)) return next();
        body = files[name];
      }
      res.setHeader('Content-Type', CONTENT_TYPES[path.extname(name)] || 'application/octet-stream');
      res.end(body);
    } catch (error) {
      next(error);
    }
    return undefined;
  });
}

export default function homeworkStandalone() {
  return {
    name: 'homework-standalone',

    // In build: dist/downloads/statistics/homeworkN/... e homeworkN.zip
    generateBundle() {
      for (const hw of HOMEWORKS) {
        const files = standaloneFiles(hw);
        // generato e quindi controllato, ma non ancora pubblicato
        if (hw.published === false) continue;
        for (const [name, content] of Object.entries(files)) {
          this.emitFile({ type: 'asset', fileName: `${OUTPUT}/${folderOf(hw)}/${name}`, source: content });
        }
        this.emitFile({ type: 'asset', fileName: `${OUTPUT}/${folderOf(hw)}.zip`, source: zipFiles(hw, files) });
      }
    },

    // In sviluppo tutti i programmi; con vite preview solo quelli che in dist
    // non ci sono perche' non ancora pubblicati, cosi' la prova dei grafici
    // (build/check-charts.mjs) apre anche loro
    configureServer(server) {
      serve(server, HOMEWORKS);
    },
    configurePreviewServer(server) {
      serve(server, UNPUBLISHED);
    },
  };
}
