/* global process, module, require, Homework9 */
// src/pages/statistics/hw9/standalone/cli.js
// La coda del file homework9.js scaricabile: la riga di comando
// node homework9.js [opzioni] e l'uso da altri script. La build la aggiunge
// dopo la libreria cosi' com'e', quindi qui non ci sono import ne' export.
//
// Funziona qualunque sia il nome del file, e in entrambi i modi in cui Node
// puo' caricarlo:
//   - CommonJS (il package.json accanto lo dichiara): require('./homework9.js')
//     restituisce la libreria, e la riga di comando parte solo se il file e'
//     quello eseguito (require.main);
//   - modulo ES (per esempio copiato da solo in un progetto con
//     "type": "module"): la libreria e' globalThis.Homework9, e la riga di
//     comando parte solo se il file e' quello eseguito, cosa che qui si
//     ricava dalla traccia dello stack, l'unico modo che non richiede
//     import.meta (che in uno script classico sarebbe un errore di sintassi).

// Command line: node homework9.js [--lambda 2] [--T 100] [--R 2000] [--seed 2026] [--k 5] [--data anscombe2] [--file points.csv [--header]] [--x src_bytes] [--y dst_bytes] [--class all] [--log] [--n 100] [--c 1] [--sigma 0.5] [--shift 0] [--rn 4] [--eps 1]
(function () {
  if (typeof window !== 'undefined' || typeof process !== 'object' || !process || !process.versions || !process.versions.node) return;
  // --file reads a CSV of the reader: fs through require (CommonJS) or getBuiltinModule (an ES module, Node 20.16 and later)
  const readFile = (file) => {
    const fs = typeof require === 'function' ? require('fs') : typeof process.getBuiltinModule === 'function' ? process.getBuiltinModule('fs') : null;
    if (!fs) throw new Error('this version of Node cannot read files from an ES module: rename the file to homework9.cjs');
    return fs.readFileSync(file, 'utf8');
  };
  const run = () => {
    process.exitCode = Homework9.runCli(process.argv.slice(2), console.log, readFile);
  };

  if (typeof module === 'object' && module && module.exports) {
    module.exports = Homework9;
    if (typeof require === 'function' && require.main === module) run();
    return;
  }

  globalThis.Homework9 = Homework9;
  // In un modulo ES require non esiste, e fino a Node 18 manca anche il
  // generatore crittografico globale (crypto): lo si carica qui, in modo
  // asincrono, e la riga di comando parte solo dopo, cosi' randomSeed()
  // usa il generatore crittografico su ogni versione di Node da 14 in su.
  const ready = globalThis.crypto
    ? Promise.resolve()
    : import('crypto').then((nodeCrypto) => {
      if (!globalThis.crypto) globalThis.crypto = nodeCrypto.webcrypto || { getRandomValues: (bytes) => nodeCrypto.randomFillSync(bytes) };
    });
  // where is this file? the first frame of a fresh stack trace says it
  const frame = (new Error().stack || '').split('\n').find((line) => /^\s+at /.test(line)) || '';
  const location = frame
    .replace(/^\s+at\s+/, '')
    .replace(/^[^(]*\((.*)\)$/, '$1')
    .replace(/:\d+:\d+$/, '');
  const normalize = (path) => {
    let s = String(path);
    if (s.startsWith('file://')) {
      s = decodeURIComponent(s.slice('file://'.length));
      if (/^\/[A-Za-z]:/.test(s)) s = s.slice(1);
    }
    s = s.replace(/\\/g, '/');
    return /^[A-Za-z]:\//.test(s) ? s.toLowerCase() : s;
  };
  const fs = typeof process.getBuiltinModule === 'function' ? process.getBuiltinModule('fs') : null;
  const real = (path) => {
    try {
      return fs ? fs.realpathSync(path) : path;
    } catch {
      return path;
    }
  };
  const entry = process.argv[1] ? normalize(real(process.argv[1])) : '';
  const self = normalize(location);
  if (entry && (entry === self || `${entry}.js` === self)) ready.then(run);
})();
