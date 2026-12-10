// src/config/homework.js
// Gli homework e i project di Statistics, condivisi con il professore
// attraverso questo sito. Per aggiungerne uno: una voce qui, il suo file in
// pages/statistics e la sua rotta in App.jsx. `type` ('homework', 'project'
// o 'thesis') serve al filtro dell'elenco; `theory` dice se la riga ha anche
// la pagina di teoria (theory/homeworkN.js).
//
// Le date sono istanti precisi, con lo scarto da UTC scritto per esteso: a
// video vengono sempre mostrate nell'ora di Roma, qualunque sia il fuso di
// chi apre la pagina, e il passaggio fra CEST e CET lo gestisce il browser.
// `completed` e' la data di completamento. Una data non ancora nota e'
// null, e si legge "da definire". `dates: false` toglie le date dalla riga e
// dalla pagina: la tesina non ha ne' completamento ne' data limite.
//
// I parametri citati nelle descrizioni vengono dalla stessa costante usata
// dal codice dell'homework: se la consegna cambia, cambia anche qui.
import { TASK as HW1 } from '../pages/statistics/hw1/task.js';

const hw1Curve = `y² = x³ + ${HW1.b} mod ${HW1.p}, G = (${HW1.G.x}, ${HW1.G.y}), k = ${HW1.k}`;

export const STATISTICS_HOMEWORK = [
  {
    slug: 'homework-1',
    name: 'Homework #1 - Exercise 1',
    type: 'homework',
    theory: true,
    description: {
      it: `Dalla chiave privata alla chiave pubblica con la moltiplicazione scalare su curva ellittica, come in Ethereum: sulla curva giocattolo della consegna (${hw1Curve}), somma dopo somma e con double-and-add. L’algoritmo animato al rallentatore. Coordinate, bit, correlazioni ed effetto valanga dei punti al variare di k, con test d’ipotesi. La discussione: funzione a senso unico o di hash?`,
      en: `From a private key to a public key with elliptic-curve scalar multiplication, as in Ethereum: on the toy curve of the assignment (${hw1Curve}), one addition at a time and with double-and-add. The algorithm animated in slow motion. Coordinates, bits, correlations and avalanche effect of the points as k varies, with hypothesis tests. The discussion: one-way function or hash function?`,
    },
    completed: '2026-10-12T08:28:00+02:00',
    due: '2026-10-15T21:00:00+02:00',
  },
  {
    slug: 'homework-2',
    name: 'Homework #1 - Exercise 2',
    type: 'homework',
    theory: true,
    description: {
      it: 'Dalla frase mnemonica all’indirizzo Ethereum: la pipeline di un wallet (BIP-39, BIP-32, BIP-44, secp256k1, Keccak-256, EIP-55) scritta da zero e verificata con i vettori di test ufficiali. La distinzione fra generazione e derivazione delle chiavi, crittografia a chiave pubblica, hashing, checksum e codifica. Le proprietà statistiche di ogni passaggio, test d’ipotesi e contesto storico.',
      en: 'From a mnemonic sentence to an Ethereum address: the wallet pipeline (BIP-39, BIP-32, BIP-44, secp256k1, Keccak-256, EIP-55) written from scratch and checked against the official test vectors. The distinction between key generation and derivation, public-key cryptography, hashing, checksums and encoding. The statistical properties of every step, hypothesis tests and historical context.',
    },
    completed: '2026-10-13T13:30:00+02:00',
    due: '2026-10-15T21:00:00+02:00',
  },
  {
    // homework-2a e non homework-2: gli indirizzi dei due esercizi
    // dell'Homework #1 restano quelli di prima fino alla fine del corso
    slug: 'homework-2a',
    name: 'Homework #2',
    type: 'homework',
    theory: true,
    description: {
      it: 'Uno schema giocattolo su secp256k1 (ElGamal su curva ellittica, chiavi private di 32 bit) e il cifrario di Cesare a confronto sullo stesso messaggio. La chiave di Cesare ritrovata con la statistica di un corpus inglese, quella dello schema giocattolo con la ricerca esaustiva, baby-step giant-step e il canguro di Pollard, che contro una chiave vera non bastano. Test d’ipotesi e contesto storico.',
      en: 'A toy scheme on secp256k1 (elliptic-curve ElGamal, 32-bit private keys) and the Caesar cipher compared on the same message. The Caesar key recovered with the statistics of an English corpus, the toy scheme’s key with exhaustive search, baby-step giant-step and Pollard’s kangaroo, which are not enough against a real key. Hypothesis tests and historical context.',
    },
    completed: '2026-10-15T20:25:00+02:00',
    due: '2026-10-22T21:00:00+02:00',
  },
  {
    slug: 'homework-3',
    name: 'Homework #3',
    type: 'homework',
    theory: true,
    description: {
      it: 'Il processo di penetrazione di m attaccanti su n sistemi, con incrementi i.i.d. di Bernoulli o di Rademacher. Traiettorie simulate del punteggio totale, medio e normalizzato al crescere di n: la legge dei grandi numeri con i limiti di Chebyshev e Hoeffding, la varianza, il teorema del limite centrale e quello di Berry-Esseen. Il ruolo di sistemi e attaccanti, test d’ipotesi e contesto storico.',
      en: 'The penetration process of m attackers on n systems, with i.i.d. Bernoulli or Rademacher increments. Simulated trajectories of the total, average and normalized score as n grows: the law of large numbers with the Chebyshev and Hoeffding bounds, the variance, the central limit theorem and the Berry-Esseen theorem. The role of systems and attackers, hypothesis tests and historical context.',
    },
    completed: '2026-10-23T12:12:00+02:00',
    due: '2026-10-29T21:00:00+01:00',
  },
  {
    // due parti, Part 1 e Part 2, in una sola pagina e con un solo indirizzo
    slug: 'homework-4',
    name: 'Homework #4',
    type: 'homework',
    theory: true,
    description: {
      it: 'Due parti in una pagina. Part 1: le formule ricorsive di Knuth e di Welford per media e varianza, ricavate passo per passo e confrontate con la formula da manuale, che perde cifre per cancellazione. Part 2: media e varianza campionarie dei punteggi dell’Homework #3, la correzione di Bessel, gli intervalli di confidenza, test d’ipotesi e contesto storico.',
      en: 'Two parts in one page. Part 1: Knuth’s and Welford’s recurrences for the mean and the variance, derived step by step and compared with the textbook formula, which loses digits to cancellation. Part 2: the sample mean and variance of the scores of Homework #3, Bessel’s correction, confidence intervals, hypothesis tests and historical context.',
    },
    completed: '2026-11-02T18:26:00+01:00',
    due: '2026-11-05T21:00:00+01:00',
  },
  {
    // due parti, Part 1 e Part 2, in una sola pagina e con un solo indirizzo
    slug: 'homework-5',
    name: 'Homework #5',
    type: 'homework',
    theory: true,
    description: {
      it: 'Due esercizi in una pagina. Esercizio 1: gli integrali di Riemann e di Lebesgue calcolati numericamente su undici funzioni e confrontati per precisione, convergenza e costo, con Dirichlet e Thomae in frazioni esatte. Esercizio 2: la funzione di ripartizione della normale, il teorema di Liouville, erf, le serie e un metodo efficiente con circa 15 cifre corrette, verificato con la tavola del NIST e con mpmath.',
      en: 'Two exercises in one page. Exercise 1: the Riemann and Lebesgue integrals computed numerically on eleven functions and compared in accuracy, convergence and cost, with Dirichlet’s and Thomae’s functions in exact fractions. Exercise 2: the distribution function of the normal law, Liouville’s theorem, erf, series and an efficient method with about 15 correct digits, checked against the NIST table and mpmath.',
    },
    completed: '2026-11-06T09:40:00+01:00',
    due: '2026-11-12T21:00:00+01:00',
  },
  {
    slug: 'homework-6',
    name: 'Homework #6',
    type: 'homework',
    theory: true,
    description: {
      it: 'L’indipendenza statistica su dati veri di sicurezza: le 22.544 connessioni di NSL-KDD. Tabella di contingenza, frequenze marginali, condizionate e attese, chi quadrato con p-value, test G, Fisher, Yates e permutazioni, residui e V di Cramér su una coppia di variabili a scelta. Poi la teoria, il paradosso di Simpson sulle ammissioni di Berkeley del 1973 e la differenza fra associazione statistica e causalità.',
      en: 'Statistical independence on real security data: the 22,544 connections of NSL-KDD. Contingency table, marginal, conditional and expected frequencies, chi-square with p-value, G test, Fisher, Yates and permutations, residuals and Cramér’s V on a pair of variables of your choice. Then the theory, Simpson’s paradox on the Berkeley admissions of 1973 and the difference between statistical association and causation.',
    },
    completed: '2026-11-13T02:27:00+01:00',
    due: '2026-11-19T21:00:00+01:00',
  },
  {
    slug: 'homework-7',
    name: 'Homework #7',
    type: 'homework',
    theory: true,
    description: {
      it: 'Le forme di convergenza della probabilità, in probabilità, quasi certa, in media quadratica e in distribuzione, con i controesempi, il loro ruolo nella legge dei grandi numeri, nel limite centrale e in altri risultati, e perché compare √n. Poi la probabilità condizionata e il teorema di Bayes con prior, verosimiglianza e posterior, su allarmi, phishing, SMS di spam e connessioni di NSL-KDD.',
      en: 'The modes of convergence of probability, in probability, almost sure, in mean square and in distribution, with their counterexamples, their role in the law of large numbers, in the central limit theorem and in other results, and why √n appears. Then conditional probability and Bayes’ theorem with prior, likelihood and posterior, on alarms, phishing, spam SMS and NSL-KDD connections.',
    },
    completed: '2026-11-21T05:08:00+01:00',
    due: '2026-11-26T21:00:00+01:00',
  },
  {
    slug: 'homework-8',
    name: 'Homework #8',
    type: 'homework',
    theory: true,
    description: {
      it: 'La correlazione e la regressione: covarianza, r come coseno, i suoi limiti e la sua legge nel campione, Spearman e Kendall; il funzionale dei minimi quadrati F(a, b) risolto con le derivate e completando i quadrati, le due rette di regressione e la verifica che r è la media geometrica dei coefficienti, anche in aritmetica esatta. Su dati simulati, sui vostri punti, su NSL-KDD, Anscombe e Galton, e nella correlation power analysis su AES.',
      en: 'Correlation and regression: covariance, r as a cosine, its limits and its law in the sample, Spearman and Kendall; the least squares functional F(a, b) solved with derivatives and by completing the squares, the two regression lines and the check that r is the geometric mean of the coefficients, also in exact arithmetic. On simulated data, on your own points, on NSL-KDD, Anscombe and Galton, and in correlation power analysis on AES.',
    },
    completed: '2026-11-28T23:59:00+01:00',
    due: '2026-12-03T21:00:00+01:00',
  },
  {
    slug: 'homework-9',
    name: 'Homework #9',
    type: 'homework',
    theory: true,
    description: {
      it: 'Il processo di Poisson simulato in tre modi: le leggi dei tempi di interarrivo e di arrivo, Exp(λ) e Gamma(k, λ), confrontate con quelle empiriche e dimostrate, e gli arrivi veri del laboratorio della tesina. Le disuguaglianze di Cauchy-Schwarz, che normalizza r, e di Hölder, fino all\'attacco peggiore a un rivelatore. Poi la regressione con una parabola: R², quando coincide con r² e il test F.',
      en: 'The Poisson process simulated in three ways: the laws of the interarrival and arrival times, Exp(λ) and Gamma(k, λ), compared with the empirical ones and proved, and the real arrivals of the thesis laboratory. The Cauchy-Schwarz inequality, which normalizes r, and Hölder\'s, up to the worst attack on a detector. Then regression with a parabola: R², when it equals r², and the F test.',
    },
    completed: '2026-12-05T21:36:00+01:00',
    due: '2026-12-10T21:00:00+01:00',
  },
  {
    slug: 'homework-10',
    name: 'Homework #10',
    type: 'homework',
    theory: true,
    description: {
      it: 'Dalla simulazione precedente, cambiando una riga, il moto browniano geometrico e il processo di Ornstein-Uhlenbeck: soluzioni, traiettorie a confronto, l\'errore dei metodi a passi e due serie vere, le scansioni SSH e il prezzo di Ethereum. La Poisson come limite della multinomiale, con la distanza esatta. Markov e Chebyshev, dimostrate per ogni legge, e la soglia di un allarme.',
      en: 'From the previous simulation, changing one line, geometric Brownian motion and the Ornstein-Uhlenbeck process: solutions, trajectories compared, the error of step-by-step methods and two real series, SSH scans and the price of Ethereum. The Poisson law as the limit of the multinomial, with the exact distance. Markov and Chebyshev, proved for every law, and the threshold of an alarm.',
    },
    completed: '2026-12-10T20:24:00+01:00',
    due: '2026-12-17T21:00:00+01:00',
  },
  {
    // progetto di gruppo: The Anomaly Guard. Il codice sta nel suo repository;
    // la pagina ne mostra la demo pubblicata (Project1.jsx)
    slug: 'project-1',
    name: 'Project #1',
    type: 'project',
    theory: false,
    description: {
      it: 'The Anomaly Guard: un sistema didattico di rilevamento delle intrusioni su richieste web simulate. Un motore a regole cerca le firme degli attacchi noti; un modello statistico, addestrato solo sul traffico legittimo, segnala ciò che se ne discosta. Si misura quanto sbaglia ciascuno: falsi positivi e negativi, curva ROC, base rate. Progetto di gruppo, con la demo funzionante nella pagina.',
      en: 'The Anomaly Guard: an educational intrusion detection system for simulated web requests. A rule engine looks for the signatures of known attacks; a statistical model, trained on legitimate traffic only, flags what departs from it. How often each one is wrong is measured: false positives and negatives, ROC curve, base rate. A group project, with the working demo on this page.',
    },
    completed: '2026-11-17T12:00:00+01:00',
    // data limite comunicata il 10/11/2026: 19/11/2026 alle 14:00, ora di Roma (CET)
    due: '2026-11-19T14:00:00+01:00',
  },
  {
    // la tesina individuale: il PDF e lo zip per rifare i test (Thesis.jsx). Non
    // ha date: ne' completamento ne' data limite
    slug: 'thesis',
    name: 'Thesis',
    type: 'thesis',
    theory: false,
    dates: false,
    description: {
      it: 'Tesina individuale: i test sequenziali di Wald e il CUSUM di Page, dimostrati con le martingale e applicati alla rilevazione dei port scan, con valori esatti, simulazioni Monte Carlo, traffico reale (CTU-13), un laboratorio con nmap e un rilevatore nel kernel Linux. Si legge il PDF e si scarica lo zip che rifà tutti i test, su Windows, macOS e Linux.',
      en: "Individual thesis: Wald's sequential tests and Page's CUSUM, proved with martingales and applied to port-scan detection, with exact values, Monte Carlo simulations, real traffic (CTU-13), a laboratory with nmap and a detector inside the Linux kernel. Read the PDF and download the zip that repeats every test, on Windows, macOS and Linux.",
    },
    completed: null,
    due: null,
  },
];
