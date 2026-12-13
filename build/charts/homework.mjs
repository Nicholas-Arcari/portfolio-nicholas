// build/charts/homework.mjs
// Le schede degli homework per la prova dei grafici (build/check-charts.mjs).
// Una scheda dice dove sta l'homework (route del sito, nome dello zip), quando
// ha finito di caricarsi (anchors: uno di questi id c'e'), quanti grafici del
// kit ha, quanti con lo zoom (zoomable, se non tutti), quante animazioni del
// kit (players), quante verifiche (checks) e se i grafici hanno la loro guida
// (guides); poi le prove sue, con il mouse (steps, i tipi sono in
// scenarios.mjs; le linee da trascinare e le curve da disegnare si provano
// anche con un dito) e i canvas che disegnano da se' (sources), con le classi
// che hanno nel sito e nello zip; e, se la sua pagina di teoria ha le guide,
// quante sono (theory: una per sezione della teoria, riquadro di formule e
// tabella). Un homework nuovo e' una scheda in piu'.
//
// Le sezioni sono gli id dei titoli delle pagine, uguali nel sito e nello zip.
// chart: il numero del grafico nella sezione; label: un pezzo del suo titolo.

// le righe in cui cercare i punti dei dati da trascinare dell'HW4: sopra la loro retta, dal basso in su
const DRAG_ROWS = Array.from({ length: 52 }, (_, i) => 0.36 - i * 0.006);
// e quelle dei punti dell'HW8 e dell'HW9 (all'apertura gli 11 di Anscombe I e II): tutta l'altezza del grafico, dall'alto in basso
const POINT_ROWS = Array.from({ length: 81 }, (_, i) => 0.1 + i * 0.01);

export const HOMEWORK = [
  {
    id: 'hw1',
    name: 'HW1.1',
    route: '/statistics/homework-1',
    zip: 'homework1',
    anchors: ['hw1-conclusion', 'hw1-discussion'],
    charts: 19,
    guides: true,
    // 7 sezioni, 3 riquadri di formule e 2 tabelle
    theory: 12,
    steps: [
      { type: 'wheel', title: 'la mappa di phi', label: 'φ|phi', at: [0.5, 0.35], tip: true },
      { type: 'box', title: 'le frequenze', label: 'N/p', tip: true },
      { type: 'sketch', title: 'dove cadono le x', section: 'hw1-stats-task-distribution', chart: 0 },
      { type: 'sketch', title: 'quante cifre cambiano', section: 'hw1-stats-ext-avalanche', chart: 0 },
    ],
    sources: [{ kind: 'animation', title: 'l\'animazione', section: 'hw1-guru', site: 'canvas.hw1-anim', zip: 'canvas.anim', box: true }],
  },
  {
    id: 'hw2',
    name: 'HW1.2',
    route: '/statistics/homework-2',
    zip: 'homework2',
    anchors: ['hw2-conclusion'],
    charts: 15,
    guides: true,
    // 10 sezioni, 6 riquadri di formule e 2 tabelle
    theory: 18,
    checks: 45,
    steps: [
      { type: 'box', title: 'le 2048 parole', label: '2048', from: [0.4, 0.05], to: [0.5, 0.9], tip: true },
      { type: 'wheel', title: 'la mappa SAC', label: 'SAC', at: [0.3, 0.3], tip: true },
      { type: 'sketch', title: 'quanto cambia un\'impronta', section: 'hw2-stats-keccak', chart: 2 },
      { type: 'sketch', title: 'quante lettere ha un indirizzo', section: 'hw2-stats-eip55', chart: 0 },
    ],
  },
  {
    id: 'hw2a',
    name: 'HW2',
    route: '/statistics/homework-2a',
    zip: 'homework2a',
    anchors: ['hw2a-conclusion'],
    charts: 8,
    guides: true,
    // 9 sezioni, 5 riquadri di formule e 2 tabelle
    theory: 16,
    players: 3,
    checks: 11,
    steps: [
      { type: 'box', title: 'i 256 byte', label: 'byte', from: [0.2, 0.3], to: [0.35, 0.8], tip: true },
      { type: 'wheel', title: 'la crescita', label: 'log2|bit' },
      { type: 'sketch', title: 'quante lettere servono', section: 'hw2a-lengths', chart: 0 },
    ],
  },
  {
    id: 'hw3',
    name: 'HW3',
    route: '/statistics/homework-3',
    zip: 'homework3',
    anchors: ['hw3-conclusion'],
    charts: 15,
    guides: true,
    // 12 sezioni, 5 riquadri di formule e una tabella
    theory: 18,
    players: 8,
    checks: 24,
    steps: [
      { type: 'slider', title: '2.1', section: 'hw3-sweep', chart: 0 },
      { type: 'slider', title: '5.1', section: 'hw3-normal', chart: 1 },
      { type: 'wheel', title: 'la varianza', section: 'hw3-variance', chart: 0 },
      { type: 'sketch', title: 'la legge dei grandi numeri', section: 'hw3-convergence', chart: 0 },
      { type: 'sketch', title: 'la varianza della quota', section: 'hw3-variance', chart: 0 },
      { type: 'sketch', title: 'la distanza dalla campana', section: 'hw3-speed', chart: 0 },
      { type: 'sketch', title: 'il tempo in vantaggio', section: 'hw3-size', chart: 0 },
      { type: 'sketch', title: 'il migliore di tanti', section: 'hw3-attackers', chart: 0 },
    ],
    sources: [{ kind: 'animation', title: 'le traiettorie', section: 'hw3-trajectories', site: 'canvas.hw3-anim', zip: 'canvas.anim', tip: true }],
  },
  {
    id: 'hw4',
    name: 'HW4',
    route: '/statistics/homework-4',
    zip: 'homework4',
    anchors: ['hw4-conclusion'],
    charts: 14,
    guides: true,
    // 9 sezioni, 6 riquadri di formule e una tabella
    theory: 16,
    players: 3,
    checks: 36,
    steps: [
      { type: 'handle', title: '2.6, n', section: 'hw4-spread', chart: 2 },
      { type: 'handle', title: '2.7, n', section: 'hw4-inference', chart: 0 },
      { type: 'wheel', title: 'gli intervalli', section: 'hw4-try-intervals', chart: 0 },
      { type: 'slider', title: '1.4', section: 'hw4-steps', chart: 0 },
      { type: 'sketch', title: '1.5, la formula dei libri', section: 'hw4-stability', chart: 0 },
      { type: 'sketch', title: '2.6, dieci volte i dati', section: 'hw4-spread', chart: 2 },
    ],
    sources: [
      { kind: 'animation', title: 'le traiettorie', section: 'hw4-trajectories', site: 'canvas.hw3-anim', zip: 'canvas.anim', tip: true },
      { kind: 'drag', title: 'i dati da trascinare', section: 'hw4-try-drag', site: 'canvas.hw4-drag', zip: 'canvas.drag', zoomAt: [0.5, 0.2], rows: DRAG_ROWS },
    ],
  },
  {
    id: 'hw5',
    name: 'HW5',
    route: '/statistics/homework-5',
    zip: 'homework5',
    anchors: ['hw5-conclusion'],
    charts: 24,
    guides: true,
    // 14 sezioni e 10 riquadri di formule
    theory: 24,
    players: 6,
    checks: 43,
    steps: [
      { type: 'handle', title: 'l\'area sotto la campana', section: 'hw5-try-area', chart: 0 },
      { type: 'handle', title: 'la soglia d\'allarme', section: 'hw5-try-alarm', chart: 0 },
      { type: 'wheel', title: 'la campana', section: 'hw5-area', chart: 0, tip: true },
      { type: 'wheel', title: 'le strisce di Riemann', section: 'hw5-riemann', chart: 0, tip: true },
      { type: 'wheel', title: 'gli strati di Lebesgue', section: 'hw5-lebesgue', chart: 0, tip: true },
      { type: 'sketch', title: 'per quanto spazio la curva arriva a ogni altezza', section: 'hw5-lebesgue', chart: 1 },
      { type: 'sketch', title: 'le altezze rimesse in ordine', section: 'hw5-lebesgue', chart: 2 },
      { type: 'sketch', title: 'Simpson al crescere dei pezzi', section: 'hw5-convergence', chart: 0 },
      { type: 'sketch', title: 'i passi di Newton', section: 'hw5-quantiles', chart: 0 },
    ],
  },
  {
    id: 'hw6',
    name: 'HW6',
    route: '/statistics/homework-6',
    zip: 'homework6',
    anchors: ['hw6-conclusion'],
    charts: 5,
    zoomable: 4,
    players: 1,
    checks: 28,
    guides: true,
    // 11 sezioni e 10 riquadri di formule
    theory: 21,
    steps: [
      { type: 'handle', title: 'alpha', section: 'hw6-try-dependence', chart: 0 },
      { type: 'choice', title: 'il livello 0,01', section: 'hw6-try-dependence', button: '^0[.,]01$' },
      { type: 'sketch', title: '3.3, il p-value al crescere dei dati', section: 'hw6-try-dependence', chart: 0 },
    ],
  },
  {
    id: 'hw7',
    name: 'HW7',
    route: '/statistics/homework-7',
    zip: 'homework7',
    anchors: ['hw7-conclusion'],
    charts: 34,
    zoomable: 29,
    players: 13,
    checks: 58,
    guides: true,
    // 12 sezioni e 10 riquadri di formule
    theory: 22,
    steps: [
      { type: 'slider', title: '1.1, la frequenza', section: 'hw7-probability' },
      { type: 'slider', title: '2.8, la soglia del filtro', section: 'hw7-spam' },
      { type: 'handle', title: '2.5, la soglia di Wald', section: 'hw7-sprt', chart: 0 },
      { type: 'wheel', title: '1.11', section: 'hw7-speed', chart: 0 },
      { type: 'sketch', title: '1.8, lo sbaglio della percentuale', section: 'hw7-root', chart: 0 },
      { type: 'sketch', title: '3.2, chi era partito convinto', section: 'hw7-bvm', chart: 0 },
    ],
    sources: [{ kind: 'editor', title: 'l\'editor della prior', section: 'hw7-try-prior', site: 'canvas.hw7-editor', zip: 'canvas.editor' }],
  },
  {
    id: 'hw8',
    name: 'HW8',
    route: '/statistics/homework-8',
    zip: 'homework8',
    anchors: ['hw8-conclusion'],
    charts: 18,
    zoomable: 17,
    checks: 77,
    guides: true,
    // 12 sezioni e 8 riquadri di formule
    theory: 20,
    steps: [
      { type: 'slider', title: '2.2, la pendenza', section: 'hw8-try-line', chart: 0 },
      { type: 'slider', title: '2.3, rho', section: 'hw8-try-rho', chart: 0 },
      { type: 'slider', title: '3.2, il rumore', section: 'hw8-try-cpa', chart: 0 },
      { type: 'box', title: '3.2, le 256 ipotesi', section: 'hw8-try-cpa', chart: 0 },
      { type: 'wheel', title: '2.7, Galton', section: 'hw8-mean', chart: 0 },
      { type: 'choice', title: '3.1, Spearman', section: 'hw8-nslkdd', button: '^Spearman$' },
      { type: 'sketch', title: '3.2, la migliore delle chiavi sbagliate', section: 'hw8-try-cpa', chart: 1 },
    ],
    sources: [{ kind: 'drag', title: 'i punti da trascinare', section: 'hw8-try-points', site: 'canvas.hw7-editor', zip: 'canvas.editor', zoomAt: [0.5, 0.5], rows: POINT_ROWS }],
  },
  {
    id: 'hw9',
    name: 'HW9',
    route: '/statistics/homework-9',
    zip: 'homework9',
    anchors: ['hw9-conclusion'],
    // 33 grafici del kit, la parabola da trascinare e i cinque piani da trascinare della 1.B
    // (i due vettori, i triangoli, Young, le sfere, l'attacco)
    charts: 39,
    players: 2,
    checks: 84,
    guides: true,
    // 15 sezioni e 9 riquadri di formule
    theory: 24,
    steps: [
      { type: 'slider', title: '1.2, l\'intensità', section: 'hw9-simulation' },
      { type: 'slider', title: 'prova dal vivo, l\'intensità', section: 'hw9-try-live', chart: 0 },
      { type: 'box', title: '1.3, gli interarrivi', section: 'hw9-interarrival', chart: 0, tip: true },
      { type: 'choice', title: '1.4, k = 50', section: 'hw9-arrival', button: '^k = 50$' },
      { type: 'choice', title: '1.9, la legge di r con n = 30', section: 'hw9-normalization', button: '^30$' },
      { type: 'choice', title: 'prova triangoli, il baricentro', section: 'hw9-try-triangles', button: 'centroid|baricentro' },
      { type: 'wheel', title: '1.10, le medie di potenza', section: 'hw9-holder', chart: 0, tip: true },
      { type: 'handle', title: '1.10, il p0 del compagno', section: 'hw9-holder', chart: 1, by: 130 },
      { type: 'slider', title: 'prova Young, l\'esponente p', section: 'hw9-try-young' },
      { type: 'choice', title: 'prova attacco, la norma l^2', section: 'hw9-try-attack', button: 'euclidean|euclidea' },
      { type: 'slider', title: 'prova attacco, epsilon', section: 'hw9-try-attack', chart: 1 },
      { type: 'handle', title: 'prova attacco, la linea di epsilon', section: 'hw9-try-attack', chart: 1 },
      { type: 'wheel', title: '2.1, NSL-KDD', section: 'hw9-dataset', chart: 0, tip: true },
      { type: 'slider', title: 'prova R² = r², la curvatura', section: 'hw9-try-equality' },
      { type: 'sketch', title: 'prova R² = r², quanto spiega la parabola', section: 'hw9-try-equality', chart: 1 },
    ],
    // i punti da prendere sono dove li mette la pagina all'apertura: lo zoom si fa su uno di loro
    sources: [
      { kind: 'drag', title: 'i due vettori', section: 'hw9-try-vectors', site: 'canvas.hw9-vectors', zip: 'canvas.editor.vectors', zoomAt: [0.6, 0.29], rows: POINT_ROWS },
      { kind: 'drag', title: 'i punti dei triangoli', section: 'hw9-try-triangles', site: 'canvas.hw9-triangles', zip: 'canvas.editor.triangles', zoomAt: [0.59, 0.43], rows: POINT_ROWS },
      { kind: 'drag', title: 'l\'angolo di Young', section: 'hw9-try-young', site: 'canvas.hw9-young', zip: 'canvas.editor.young', zoomAt: [0.6, 0.6], rows: POINT_ROWS },
      { kind: 'drag', title: 'i punti sulle sfere', section: 'hw9-try-young', site: 'canvas.hw9-balls', zip: 'canvas.editor.balls', zoomAt: [0.82, 0.32], rows: POINT_ROWS },
      { kind: 'drag', title: 'la connessione dell\'attaccante', section: 'hw9-try-attack', site: 'canvas.hw9-attack', zip: 'canvas.editor.attack', zoomAt: [0.11, 0.78], rows: POINT_ROWS },
      { kind: 'drag', title: 'la parabola da trascinare', section: 'hw9-try-parabola', site: 'canvas.hw7-editor', zip: 'canvas.editor', zoomAt: [0.5, 0.5], rows: POINT_ROWS },
    ],
  },
  {
    id: 'hw10',
    name: 'HW10',
    route: '/statistics/homework-10',
    zip: 'homework10',
    anchors: ['hw10-conclusion'],
    // 25 grafici del kit, la mappa dei due conteggi e le masse da trascinare
    charts: 27,
    players: 7,
    checks: 63,
    guides: true,
    // 12 sezioni, 9 riquadri di formule e 3 tabelle
    theory: 24,
    steps: [
      { type: 'slider', title: '1.1, i salti', section: 'hw10-bridge', chart: 0 },
      { type: 'handle', title: '1.1, la linea di n', section: 'hw10-bridge', chart: 1 },
      { type: 'slider', title: '1.2, la crescita', section: 'hw10-gbm', chart: 0 },
      { type: 'wheel', title: '1.2, le traiettorie', section: 'hw10-gbm', chart: 0, tip: true },
      { type: 'choice', title: '1.3, 500 traiettorie', section: 'hw10-ou', button: '^500$' },
      { type: 'box', title: '1.4, la varianza', section: 'hw10-compare', chart: 0, tip: true },
      { type: 'slider', title: 'prova stesso rumore, il richiamo', section: 'hw10-try-pair', chart: 0 },
      { type: 'handle', title: 'prova stesso rumore, la linea del livello', section: 'hw10-try-pair', chart: 0 },
      { type: 'slider', title: '1.5, la volatilita\'', section: 'hw10-error', chart: 0 },
      { type: 'choice', title: 'prova Eulero, il GBM', section: 'hw10-try-euler', button: '^(Geometric Brownian|Browniano geometrico)$' },
      { type: 'choice', title: 'prova indovinare, una risposta', section: 'hw10-try-guess', button: '^Ornstein-Uhlenbeck$' },
      { type: 'choice', title: 'prova indovinare, un\'altra difficolta\'', section: 'hw10-try-guess', button: '^(Hard|Difficile)' },
      { type: 'choice', title: '1.7, il prezzo di Ethereum', section: 'hw10-real', button: 'Ethereum' },
      { type: 'handle', title: 'prova mappa, la linea di n', section: 'hw10-try-limit', chart: 1 },
      { type: 'choice', title: 'prova masse, l\'uguaglianza in Chebyshev', section: 'hw10-try-masses', button: '(Equality in|Uguaglianza in) Chebyshev' },
      { type: 'choice', title: 'prova masse, di nuovo la legge di partenza', section: 'hw10-try-masses', button: '^(Decreasing|Decrescente)$' },
      { type: 'handle', title: '3.4, la soglia', section: 'hw10-continuous', chart: 0 },
      { type: 'wheel', title: '3.5, i limiti', section: 'hw10-tighter', chart: 0, tip: true },
      { type: 'choice', title: '3.6, l\'1% di falsi allarmi', section: 'hw10-alarm', button: '^1%$' },
      { type: 'sketch', title: '1.3, la media con la molla', section: 'hw10-ou', chart: 0 },
      { type: 'sketch', title: '1.6, quanto spesso il test se ne accorge', section: 'hw10-recognize', chart: 1 },
    ],
    sources: [
      { kind: 'drag', title: 'il punto dei conteggi attesi', section: 'hw10-try-limit', site: 'canvas.hw10-map', zip: 'canvas.editor.map', zoomAt: [0.25, 0.837], rows: POINT_ROWS },
      { kind: 'drag', title: 'le masse', section: 'hw10-try-masses', site: 'canvas.hw10-masses', zip: 'canvas.editor.masses', zoomAt: [0.29, 0.3], rows: POINT_ROWS, by: [0, 40] },
    ],
  },
];
