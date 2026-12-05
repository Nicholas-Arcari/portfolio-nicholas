// src/pages/statistics/hw9/texts.js
// I testi dell'Homework #9 in italiano e in inglese, per la pagina del sito
// e per il programma scaricabile: le due versioni dicono le stesse cose con
// le stesse parole. Ogni numero arriva dagli argomenti (i calcoli sui dati)
// o dalle costanti della libreria: nessuna frase contiene un risultato
// scritto a mano.
import { DATA_SOURCE, DEFAULT_SEED, EDITOR_MAX, GALTON, GRID_P, LAB, LIMITS, ORDERS, SHIFTS, SIGNIFICANCE } from './homework9.js';
import { LILLIEFORS_B, LIVE_WINDOW, T1_DELAY, TRIANGLES_EXACT_MAX, pParts } from './view.js';

/** The assignment as the professor wrote it, in English: the two exercises, and part 1.B between them. */
export const originalAssignment = () => [
  { type: 'item', text: 'Exercise 1. Simulate a Poisson process with rate λ. Determine the empirical distributions of the arrival times and interarrival times, compare them with the corresponding theoretical distributions, and prove the theoretical results.' },
  { type: 'item', text: "1.B Prove the Cauchy-Schwarz inequality |x·y| ≤ ‖x‖ ‖y‖, useful for the normalization of r, and optionally its generalization, Hölder's inequality." },
  { type: 'item', text: 'Exercise 2. Perform the regression exercise using a parabola instead of a straight line. Discuss the coefficient of determination (R²), highlighting the differences from the linear case and examining whether, and under what conditions, it coincides with the square of the Pearson correlation coefficient.' },
];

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
  // significant digits, for numbers whose size is not known in advance (coefficients, sums of squares)
  const sig = (v, digits = 4) => {
    if (missing(v)) return na;
    if (!Number.isFinite(v)) return v > 0 ? '∞' : '-∞';
    if (v === 0) return '0';
    const a = Math.abs(v);
    if (a >= 1e9 || a < 1e-4) {
      const e = Math.floor(Math.log10(a));
      return `${local((v / 10 ** e).toFixed(digits - 1))} ${times} 10^${e}`;
    }
    const decimals = Math.max(0, digits - 1 - Math.floor(Math.log10(a)));
    return num(v, Math.min(decimals, 12));
  };
  return {
    decimal,
    na,
    times,
    int: (v) => (missing(v) ? na : `${v < 0 ? '-' : ''}${group(String(Math.round(Math.abs(Number(v)))))}`),
    num,
    sig,
    pct: (v, digits = 1) => (missing(v) ? na : `${local((100 * v).toFixed(digits))}%`),
    // a p-value: four decimals down to 0.001, then a power of ten, also below 10^-300 where p itself is 0
    p: (p, log10p = Math.log10(p)) => {
      if (missing(p) && missing(log10p)) return na;
      if (p >= 0.001) return local(p.toFixed(4));
      const { m, e } = pParts(p, log10p);
      return `${local(m.toFixed(2))} ${times} 10^${e}`;
    },
    // a power of ten: 10^-4
    power: (v) => (v > 0 ? `10^${Math.round(Math.log10(v))}` : na),
    // a term of a sum with its sign: "+ 0.5", "- 0.1267"
    signed: (v, digits = 4) => (missing(v) ? `+ ${na}` : v < 0 ? `- ${sig(-v, digits)}` : `+ ${sig(v, digits)}`),
    plain: (v) => (missing(v) ? na : local(String(v))),
    // a number exactly as computed, every digit (the double, shortest form)
    exact: (v) => (missing(v) ? na : local(String(v))),
    // significant digits without the zeros at the end: 2,5 and not 2,5000
    short: (v, digits = 5) => {
      const t = sig(v, digits);
      if (t.includes(times) || !t.includes(decimal)) return t;
      let end = t.length;
      while (t[end - 1] === '0') end--;
      if (t[end - 1] === decimal) end--;
      return t.slice(0, end);
    },
  };
}

/** A list in words: a, b and c. */
const listOf = (items, and) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`);

// ---------------------------------------------------------------------------
// ITALIANO
// ---------------------------------------------------------------------------

const IT = formatters(',', '.', 'n/d', '×');
// l'articolo davanti a un numero segue il numero letto a voce: si elide
// quando comincia per vocale (l'8%, l'11%, l'84,4%, l'1,5%, ma il 18%,
// il 6,0%, il 1.127), diventa lo davanti allo zero (lo 0,5%)
const ELIDED = { il: "l'", nel: "nell'", del: "dell'", al: "all'", dal: "dall'", sul: "sull'" };
const ZERO = { il: 'lo', nel: 'nello', del: 'dello', al: 'allo', dal: 'dallo', sul: 'sullo' };
const art = (prep, number) => {
  if (/^(8|11(?!\d)|1(?![\d.]))/.test(number)) return `${ELIDED[prep]}${number}`;
  return `${/^0/.test(number) ? ZERO[prep] : prep} ${number}`;
};
const verdictIt = (p) => (p < SIGNIFICANCE ? 'rifiutata' : 'non rifiutata');

const it = {
  fmt: IT,
  ui: {
    index: 'Indice',
    indexTitle: `Indice dell'homework`,
    close: 'Chiudi',
    backToTop: 'Torna su',
    computing: 'Calcolo in corso...',
    language: 'Lingua',
    error: (message) => `Il calcolo non è riuscito: ${message}`,
    yes: 'sì',
    no: 'no',
  },
  names: {
    sources: { simulated: 'Parabola simulata', yours: 'I vostri punti', nslkdd: 'NSL-KDD', anscombe: 'Anscombe', galton: 'Galton' },
    classes: { normal: 'normali', dos: 'DoS', probe: 'Probe', r2l: 'R2L', u2r: 'U2R' },
    allClasses: 'tutte le connessioni',
    transforms: { none: 'valori', log: 'log10(1 + v)' },
    parent: 'media dei genitori (pollici)',
    child: 'figlio (pollici)',
    residual: 'residuo',
    simulatedLabel: (n, c, sigma, shift) => `${IT.int(n)} punti di y = 1 + x/2 + ${IT.num(c, 1)} x² + ${IT.num(sigma, 2)} Z, x uniforme su [${IT.num(shift - 1, 2)}; ${IT.num(shift + 1, 2)}]`,
    yoursLabel: 'i vostri punti',
    anscombeLabel: (k) => `l'insieme ${k} di Anscombe`,
    galtonLabel: 'le 928 coppie genitori-figlio di Galton',
    nslLabel: (cls, log) => `NSL-KDD, ${cls}${log ? ', in logaritmo' : ''}`,
    datasets: {
      chosen: 'Il dataset scelto',
      anscombe1: 'Anscombe I',
      anscombe2: 'Anscombe II',
      anscombe3: 'Anscombe III',
      anscombe4: 'Anscombe IV',
      galton: 'Galton',
      nslBytes: 'NSL-KDD, log dei byte inviati e ricevuti',
      nslSame: 'NSL-KDD, same_srv_rate e diff_srv_rate',
      simulatedLine: 'Simulato, c = 0 (una retta)',
      simulatedCurve: 'Simulato, c = 1, x simmetrica',
    },
    methods: { gaps: 'Interarrivi esponenziali', uniforms: 'Prima il numero, poi tempi uniformi', grid: `Griglia di Bernoulli, p = ${String(GRID_P).replace('.', ',')}` },
    streams: { benign: 'I 20 host benigni uniti', 'benign-active': 'I 20 uniti, finché sono tutti attivi', 'nmap-T4': 'nmap -T4: lo scanner', 'nmap-T1': 'nmap -T1: lo scanner', host: (h) => `Host benigno ${h}` },
    streamsShort: { benign: 'uniti', 'benign-active': 'uniti, attivi', 'nmap-T4': 'nmap -T4', 'nmap-T1': 'nmap -T1' },
    time: 't (secondi)',
    count: 'N(t)',
    gap: 'interarrivo (secondi)',
    expQuantile: 'quantile di Exp(λ)',
    expQuantileFitted: `quantile dell'esponenziale stimata`,
    sample: 'interarrivi, ordinati',
    ecdfY: 'funzione di ripartizione',
    kept: 'arrivi tenuti',
    rest: 'arrivi scartati',
    index: 'numero di interarrivo',
    tk: (k) => `T_${k} (secondi)`,
    share: 'T_i / T',
  },
  sections: {
    assignment: '0. La consegna',
    poisson: '1. Esercizio 1: il processo di Poisson e la disuguaglianza di Cauchy-Schwarz',
    definition: '1.1 Il processo e le sue tre definizioni',
    simulation: '1.2 Simularlo, in tre modi',
    tryLive: 'Prova: il processo dal vivo',
    interarrival: '1.3 I tempi di interarrivo: Exp(λ)',
    arrival: '1.4 I tempi di arrivo: Gamma(k, λ)',
    counts: '1.5 I conteggi, e gli arrivi dato il loro numero',
    tryBuild: 'Prova: costruire il processo con lanci di moneta',
    superposition: '1.6 Sovrapposizione e diradamento',
    lab: '1.7 Arrivi veri: il laboratorio della tesina',
    cauchy: '1.8 Esercizio 1.B: Cauchy-Schwarz, tre dimostrazioni',
    tryVectors: 'Prova: due vettori e la parabola',
    normalization: '1.9 La normalizzazione di r',
    tryTriangles: 'Prova: 1 - r² come triangoli',
    holder: '1.10 La disuguaglianza di Hölder',
    tryYoung: 'Prova: Young e le palle ℓ^p',
    tryAttack: "Prova: l'attacco peggiore a un IDS",
    parabola: '2. Esercizio 2: la parabola',
    dataset: '2.1 Il dataset (X, Y)',
    tryParabola: 'Prova: la parabola da trascinare',
    problem: '2.2 Il problema: il funzionale F(a, b, c)',
    two: '2.3 Le due parabole di regressione',
    determination: "2.4 R² per la parabola: che cosa cambia",
    equality: '2.5 Quando R² è uguale a r²?',
    tryEquality: 'Prova: quando R² = r²',
    inference: '2.6 Il test F, R² corretto e i gradi più alti',
    numerics: '2.7 Calcolarlo: condizionamento e aritmetica esatta',
    checks: '3. Verifiche',
    tests: '4. Riepilogo dei test statistici',
    history: '5. Contesto storico',
    conclusion: '6. Conclusioni',
  },
  assignment: {
    intro: [
      `La consegna ha due esercizi e una parte 1.B fra loro. Il primo chiede di simulare un processo di Poisson di intensità λ, di ricavare le distribuzioni empiriche dei tempi di arrivo e dei tempi di interarrivo, di confrontarle con quelle teoriche e di dimostrare i risultati teorici. La parte 1.B chiede di dimostrare la disuguaglianza di Cauchy-Schwarz |x·y| ≤ ‖x‖ ‖y‖, utile per la normalizzazione di r, e se si vuole la sua generalizzazione, la disuguaglianza di Hölder. Il secondo chiede di rifare l'esercizio di regressione dell'Homework #8 con una parabola al posto della retta e di discutere il coefficiente di determinazione R²: che cosa cambia rispetto al caso lineare, e se e quando coincide con il quadrato del coefficiente di correlazione di Pearson.`,
      `La sezione 1 segue il primo esercizio. Definisce il processo in tre modi equivalenti (1.1) e lo simula in tre modi che seguono le tre definizioni (1.2). Gli interarrivi sono confrontati con Exp(λ) e il risultato è dimostrato (1.3); i tempi di arrivo sono confrontati con Gamma(k, λ) e dimostrati tre volte (1.4). I conteggi N(T) e gli arrivi dato il loro numero completano il quadro (1.5). Seguono due risultati che contano in sicurezza, la sovrapposizione e il diradamento (1.6), e poi una domanda a cui la simulazione non può rispondere: gli arrivi veri sono di Poisson? Le connessioni del laboratorio della mia tesina dicono di no, e dicono perché (1.7). La parte 1.B chiude la sezione: tre dimostrazioni di Cauchy-Schwarz, con il caso di uguaglianza (1.8); che cosa ne segue per r, il coseno di un angolo, con 1 - r² scritto come una somma di aree di triangoli e la legge esatta di r per dati indipendenti (1.9); la disuguaglianza di Hölder, dimostrata con quella di Young, con Minkowski, Lyapunov e la dualità delle norme, che dice qual è l'attacco peggiore a un rivelatore lineare (1.10).`,
      `La sezione 2 segue il secondo esercizio, sugli stessi dataset dell'Homework #8. Pone e risolve il problema dei minimi quadrati per la parabola (2.2), disegna le due parabole, y su x e x su y, come l'Homework #8 disegnava le due rette (2.3), definisce R² per la parabola ed elenca che cosa cambia (2.4). Alla domanda della consegna risponde un teorema con la sua dimostrazione (2.5): R² = r² esattamente quando i residui della retta sono incorrelati con x², con i casi in cui succede. Seguono il test F, R² corretto e i gradi più alti (2.6), e poi come calcolare tutto questo senza perdere cifre, verificato in aritmetica esatta (2.7). La pagina si chiude con le verifiche, il riepilogo dei test, il contesto storico e le conclusioni.`,
      `Tutti i numeri sono calcolati nel browser dal generatore con seme 2026, e il programma scaricabile stampa gli stessi. I grafici si ingrandiscono (Ctrl + rotella, oppure un rettangolo trascinato; doppio clic per tornare alla vista intera) e le voci delle legende sono pulsanti che nascondono le parti del disegno.`,
    ],
    originalTitle: 'Il testo originale della consegna',
    originalNote: 'Come lo ha scritto il professore, in inglese.',
  },
  poisson: {
    intro: `Eventi che accadono uno alla volta, in istanti casuali, senza memoria del passato e con una frequenza media costante: i tentativi di connessione che arrivano a un server, i login falliti su un account, gli allarmi di un sistema di rilevamento delle intrusioni in una giornata tranquilla. Il processo di Poisson è il modello di questi arrivi, e il riferimento rispetto al quale si misura un'anomalia.`,
  },
  definition: {
    paras: [
      `Un processo di conteggio N(t), t ≥ 0, conta gli arrivi in (0, t]: parte da N(0) = 0, assume valori interi e non decresce mai. I tempi di arrivo sono T_1 < T_2 < ..., gli istanti dei salti, e i tempi di interarrivo (gli interarrivi) sono X_1 = T_1, X_i = T_i - T_(i-1). Il processo di Poisson di intensità λ > 0 ha tre definizioni classiche, ed esse sono equivalenti:`,
    ],
    formulas: 'A. Incrementi indipendenti e stazionari, e N(t) ~ Poisson(λt):\n     P(N(s + t) - N(s) = n) = e^(-λt) (λt)^n / n!,   n = 0, 1, 2, ...\nB. Incrementi indipendenti e stazionari, e in un intervallo breve h:\n     P(N(h) = 1) = λh + o(h),   P(N(h) ≥ 2) = o(h)\nC. Gli interarrivi X_1, X_2, ... sono indipendenti, ciascuno Exp(λ):\n     P(X_i > t) = e^(-λt),   T_n = X_1 + ... + X_n,   N(t) = max { n : T_n ≤ t }',
    after: [
      `Da A a B: P(N(h) = 1) = λh e^(-λh) = λh + o(h) e P(N(h) ≥ 2) = 1 - e^(-λh)(1 + λh) = o(h). Da B ad A: con P_n(t) = P(N(t) = n), l'indipendenza degli incrementi dà P_n(t + h) = P_n(t)(1 - λh) + P_(n-1)(t) λh + o(h), quindi P_n'(t) = -λ P_n(t) + λ P_(n-1)(t), con P_0(0) = 1 e P_n(0) = 0 per n ≥ 1; la soluzione, per induzione su n, è P_n(t) = e^(-λt)(λt)^n/n!. Da A a C è il teorema di 1.3, da C ad A la dualità di 1.4: le tre definizioni descrivono lo stesso processo.`,
      `La definizione B è quella che un analista di sicurezza riconosce: in un intervallo breve al più un evento, con probabilità proporzionale alla sua durata, indipendentemente dal passato. La definizione C è quella che un computer sa simulare. La definizione A è quella che un test sa controllare, contando.`,
    ],
  },
  simulation: {
    intro: `Scegliete l'intensità λ, l'orizzonte T e il numero R di ripetizioni. Ogni scelta ricalcola le sezioni da 1.2 a 1.5; "Un'altra traiettoria" ne estrae una nuova con le stesse impostazioni.`,
    lambdaLabel: (v) => `Intensità λ: ${IT.plain(v)} arrivi al secondo`,
    horizonLabel: (v) => `Orizzonte T: ${IT.int(v)} secondi`,
    repetitionsLabel: (v) => `Ripetizioni R: ${IT.int(v)}`,
    methodLabel: 'La traiettoria disegnata è ottenuta con',
    newPath: `Un'altra traiettoria`,
    algorithms: [
      `Primo modo, dalla definizione C: estrarre gli interarrivi. Se U è uniforme su (0, 1), X = -ln(U)/λ è Exp(λ), perché P(X > t) = P(U < e^(-λt)) = e^(-λt): l'inversa della funzione di ripartizione trasforma un'uniforme in qualunque legge continua. Gli arrivi sono le somme progressive degli interarrivi, finché non superano T.`,
      `Secondo modo, da 1.5: estrarre prima quanti arrivi ci sono, N(T) ~ Poisson(λT), per inversione (il più piccolo n la cui funzione di ripartizione raggiunge U, cercato a partire dalla moda), poi collocarli uniformemente in (0, T] e ordinarli. Serve il teorema di 1.5: dato N(T) = n, i tempi di arrivo sono distribuiti come n tempi uniformi ordinati.`,
      `Terzo modo, dalla definizione B: dividere il tempo in passi di durata dt = p/λ e in ogni passo lanciare una moneta che dà un arrivo con probabilità p. Con p piccolo il processo è vicino a quello di Poisson; "Prova: costruire il processo con lanci di moneta" misura quanto. I passi senza arrivo non vanno lanciati uno per uno: il loro numero prima del prossimo arrivo è geometrico, e lo dà una sola uniforme.`,
    ],
    formulas: 'interarrivi:  X = -ln(U)/λ,   T_i = T_(i-1) + X_i\nconteggio:    N = min { n : P(Poisson(λT) ≤ n) ≥ U },   poi T_(i) = T · U_(i), ordinati\ngriglia:      passi di dt = p/λ;  G = ceil(ln U / ln(1 - p)) passi fino al prossimo arrivo',
    pathTitle: (lambda, T, method) => `Una traiettoria del processo: λ = ${IT.plain(lambda)}, T = ${IT.int(T)} s, con ${method.toLowerCase()}`,
    pathNote: `Il riproduttore scorre gli arrivi uno alla volta: ogni gradino della scala è un arrivo, ogni tratto orizzontale un interarrivo.`,
    readout: (f, lambda, T) => `${IT.int(f.arrivals.length)} arrivi in ${IT.int(T)} secondi, contro λT = ${IT.num(lambda * T, 0)} attesi (deviazione standard √(λT) = ${IT.num(Math.sqrt(lambda * T), 1)}); interarrivo medio ${IT.num(f.analysis.mean, 4)} s contro 1/λ = ${IT.num(1 / lambda, 4)} s.`,
    methodsTitle: (R) => `I tre modi a confronto, ${IT.int(R)} ripetizioni ciascuno`,
    cols: { method: 'Modo', mean: 'Media N(T)', variance: 'Varianza', ratio: 'Var/media', fit: 'p del χ²', dispersion: 'p dispersione', ks: 'p del KS' },
    short: { gaps: 'Interarrivi', uniforms: 'Conteggio', grid: 'Griglia' },
    tableNote: `Le colonne: media e varianza degli R conteggi N(T); p del test χ² dei conteggi contro Poisson(λT) e del loro indice di dispersione; p del test KS degli interarrivi di una traiettoria contro Exp(λ). "Conteggio" è il secondo modo (prima N(T), poi tempi uniformi), "Griglia" il terzo.`,
    methodsResult: (rows, lambda, T) => `I tre modi danno conteggi con media e varianza entrambe vicine a λT = ${IT.num(lambda * T, 0)} (varianza/media ${listOf(rows.map((r) => IT.num(r.ratio, 3)), 'e')}), conteggi che il test χ² non distingue da Poisson(λT) (p = ${listOf(rows.map((r) => IT.p(r.fit.p, r.fit.log10p)), 'e')}) e interarrivi che il test KS non distingue da Exp(λ). La griglia è un'approssimazione, ma con p = ${IT.plain(GRID_P)} è già invisibile a queste numerosità: il riquadro successivo mostra dove diventa visibile.`,
    running: (done, total) => `Ripetizioni: ${IT.int(done)} di ${IT.int(total)}...`,
    tooFew: (n) => `Questa traiettoria ha solo ${IT.int(n)} arrivi: troppo pochi per i confronti di 1.3. Estraetene un'altra o scegliete λ o T più grandi.`,
  },
  tryLive: {
    intro: [
      `Un processo di Poisson che scorre mentre lo guardate: l'orologio avanza (un secondo simulato al secondo, o più in fretta) e ogni arrivo è disegnato quando accade. Sotto, gli interarrivi raccolti finora contro la densità di Exp(λ), e i conteggi delle finestre di un secondo già chiuse contro Poisson(λ). All'inizio gli istogrammi sono grossolani; dopo un minuto o due si adagiano sulle curve: è la legge dei grandi numeri al lavoro sulle distribuzioni empiriche.`,
    ],
    lambdaLabel: (v) => `Intensità λ: ${IT.plain(v)} al secondo`,
    speedLabel: `Velocità dell'orologio`,
    play: 'Avvia',
    pause: 'Pausa',
    restart: 'Ricomincia',
    pathTitle: (lambda) => `Il processo mentre scorre, λ = ${IT.plain(lambda)} al secondo`,
    gapsTitle: (lambda) => `Gli interarrivi finora contro la densità di Exp(${IT.plain(lambda)})`,
    countsTitle: (lambda) => `Arrivi per finestra di ${IT.int(LIVE_WINDOW)} s contro Poisson(${IT.plain(lambda * LIVE_WINDOW)})`,
    stopped: (n) => `Il processo si è fermato dopo ${IT.int(n)} arrivi: "Ricomincia" lo fa ripartire da zero.`,
    readout: (live, charts) => `Orologio: ${IT.num(live.clock, 1)} s; ${IT.int(live.arrivals.length)} arrivi (λt = ${IT.num(live.lambda * live.clock, 1)}); ${charts.windows.length === 1 ? '1 finestra chiusa' : `${IT.int(charts.windows.length)} finestre chiuse`}${charts.ks ? `; distanza KS degli interarrivi da Exp(λ) ${IT.num(charts.ks.D, 3)}, p = ${IT.p(charts.ks.p, charts.ks.log10p)}` : ''}.`,
  },
  interarrival: {
    theorem: 'Teorema. In un processo di Poisson di intensità λ (definizione A) gli interarrivi X_1, X_2, ... sono indipendenti e hanno ciascuno la legge esponenziale di parametro λ: P(X_i > t) = e^(-λt), densità λ e^(-λt), media 1/λ, varianza 1/λ².',
    proof: [
      `Dimostrazione. Il primo interarrivo supera t esattamente quando (0, t] non contiene arrivi: P(X_1 > t) = P(N(t) = 0) = e^(-λt). Per il secondo si condiziona al primo arrivo: dato X_1 = s, X_2 > t vuol dire nessun arrivo in (s, s + t]. Quell'incremento è indipendente da ciò che è successo in (0, s] (incrementi indipendenti) e ha la legge di N(t) (incrementi stazionari), quindi P(X_2 > t | X_1 = s) = P(N(t) = 0) = e^(-λt), qualunque sia s. Dunque X_2 è indipendente da X_1 ed è Exp(λ). Lo stesso argomento, condizionando a T_(n-1) = s, vale per ogni X_n. (Il condizionamento all'evento X_1 = s, di probabilità nulla, si rende rigoroso con la proprietà di Markov forte del processo nei tempi d'arresto T_n.)`,
      `La legge esponenziale è l'unica legge continua senza memoria: P(X > s + t | X > s) = P(X > t) per ogni s, t ≥ 0. Infatti con g(t) = P(X > t) la condizione è g(s + t) = g(s) g(t); g è monotona, quindi le sole soluzioni sono g(t) = e^(-λt) (l'equazione funzionale di Cauchy). Un processo con interarrivi dotati di memoria non avrebbe incrementi indipendenti: l'assenza di memoria degli interarrivi è l'indipendenza degli incrementi, vista dagli arrivi.`,
    ],
    formulas: 'P(X_1 > t) = P(N(t) = 0) = e^(-λt)\nP(X_n > t | T_(n-1) = s) = P(N(s + t) - N(s) = 0) = e^(-λt)\nE[X] = 1/λ,   Var[X] = 1/λ²,   mediana = ln 2/λ,   P(X > s + t | X > s) = e^(-λt)',
    histTitle: (lambda) => `Gli interarrivi della traiettoria contro la densità di Exp(${IT.plain(lambda)})`,
    ecdfTitle: (lambda) => `Funzione di ripartizione empirica degli interarrivi contro quella di Exp(${IT.plain(lambda)}), con la distanza KS`,
    qqTitle: (lambda) => `Grafico quantile-quantile: gli interarrivi, ordinati, contro i quantili di Exp(${IT.plain(lambda)})`,
    memoryTitle: (lambda) => `L'assenza di memoria: fra gli interarrivi più lunghi di s, la quota più lunga di s + t, contro e^(-${IT.plain(lambda)} t)`,
    memoryText: `Se gli interarrivi non hanno memoria, la quota di quelli più lunghi di s + t fra quelli più lunghi di s non dipende da s: le curve per s = 0, mezzo interarrivo medio, uno e due interarrivi medi dovrebbero stare sulla stessa esponenziale. Più s è grande, meno interarrivi restano, e più la curva è rumorosa.`,
    tableTitle: 'Gli interarrivi della traiettoria contro Exp(λ)',
    cols: { quantity: 'Quantità', sample: 'Nella traiettoria', theory: 'Exp(λ)' },
    rows: { n: 'Interarrivi', mean: 'Media', sd: 'Deviazione standard', cv: 'Coefficiente di variazione', median: 'Mediana', beyond: 'Quota più lunga della media 1/λ' },
    tests: `I due test. Kolmogorov-Smirnov confronta la funzione di ripartizione empirica con quella di Exp(λ): la sua statistica D è la massima distanza verticale fra le due, e la sua legge sotto l'ipotesi è nota esattamente per ogni n (Kolmogorov, 1933; il calcolo esatto segue Durbin, 1973, come lo hanno scritto Marsaglia, Tsang e Wang nel 2003). Ljung-Box controlla l'indipendenza: somma i quadrati delle autocorrelazioni degli interarrivi fino al ritardo 10, che con l'indipendenza è circa un χ² con 10 gradi di libertà.`,
    result: (f, lambda) => `Nella traiettoria: interarrivo medio ${IT.num(f.analysis.mean, 4)} s contro 1/λ = ${IT.num(1 / lambda, 4)}; coefficiente di variazione ${IT.num(f.analysis.cv, 3)} contro 1; distanza KS D = ${IT.num(f.analysis.ks.D, 4)} con n = ${IT.int(f.analysis.n)}, p = ${IT.p(f.analysis.ks.p, f.analysis.ks.log10p)} (${verdictIt(f.analysis.ks.p)} al 5%); Ljung-Box Q = ${IT.num(f.analysis.lb.Q, 2)}, p = ${IT.p(f.analysis.lb.p, f.analysis.lb.log10p)} (${verdictIt(f.analysis.lb.p)}).`,
  },
  arrival: {
    theorem: 'Teorema. Il k-esimo tempo di arrivo T_k = X_1 + ... + X_k ha la legge Gamma di forma k e intensità λ (la legge di Erlang): densità f(t) = λ^k t^(k-1) e^(-λt)/(k - 1)!, media k/λ, varianza k/λ².',
    proofs: [
      `Prima dimostrazione, per dualità con i conteggi. Il k-esimo arrivo avviene entro t esattamente quando in (0, t] ci sono almeno k arrivi: {T_k ≤ t} = {N(t) ≥ k}. Quindi P(T_k ≤ t) = 1 - Σ_(j<k) e^(-λt)(λt)^j/j!. Derivando, la somma è telescopica: d/dt [e^(-λt)(λt)^j/j!] = λ e^(-λt)(λt)^(j-1)/(j-1)! - λ e^(-λt)(λt)^j/j!, e sopravvive solo l'ultimo termine, f(t) = λ e^(-λt)(λt)^(k-1)/(k-1)!.`,
      `Seconda dimostrazione, per convoluzione e induzione. T_1 = X_1 è Exp(λ), cioè Gamma(1, λ). Se T_k è Gamma(k, λ), T_(k+1) = T_k + X_(k+1) con X_(k+1) indipendente, quindi la sua densità è ∫_0^t λ^k s^(k-1) e^(-λs)/(k-1)! · λ e^(-λ(t-s)) ds = λ^(k+1) e^(-λt) t^k/k!.`,
      `Terza dimostrazione, con le funzioni generatrici dei momenti. E[e^(uX)] = λ/(λ - u) per u < λ; una somma di variabili indipendenti ha il prodotto, quindi E[e^(u T_k)] = (λ/(λ - u))^k, la generatrice di Gamma(k, λ), che determina la legge. Media e varianza si sommano: k/λ e k/λ². Per il teorema del limite centrale, per k grande T_k è vicino alla legge normale con la stessa media e la stessa varianza: la curva tratteggiata del grafico.`,
      `La legge congiunta dei primi n arrivi segue dagli interarrivi con il cambio di variabili t_i = x_1 + ... + x_i, il cui jacobiano vale 1: f(t_1, ..., t_n) = λ^n e^(-λ t_n) su 0 < t_1 < ... < t_n. Dipende solo dall'ultimo tempo: la usa la sezione 1.5.`,
    ],
    formulas: '{T_k ≤ t} = {N(t) ≥ k}   =>   P(T_k ≤ t) = 1 - Σ_(j=0)^(k-1) e^(-λt) (λt)^j / j!\nf_(T_k)(t) = λ^k t^(k-1) e^(-λt) / (k - 1)!,   E[T_k] = k/λ,   Var[T_k] = k/λ²\nE[e^(u T_k)] = (λ / (λ - u))^k',
    orderLabel: `Ordine k dell'arrivo`,
    intro: (R) => `La distribuzione empirica di T_k richiede molte traiettorie: la pagina ripete il processo R = ${IT.int(R)} volte (ciascuna seguita finché ha superato T e ha almeno ${ORDERS[ORDERS.length - 1]} arrivi) e conserva i tempi di arrivo per k = ${listOf(ORDERS.map(String), 'e')}.`,
    histTitle: (k, lambda, R) => `T_${k} in ${IT.int(R)} ripetizioni contro Gamma(${k}; ${IT.plain(lambda)}), e la legge normale con la stessa media e la stessa varianza`,
    ecdfTitle: (k, lambda) => `Funzione di ripartizione empirica di T_${k} contro quella di Gamma(${k}; ${IT.plain(lambda)})`,
    tableTitle: (R) => `Ogni ordine k: i momenti di T_k in ${IT.int(R)} ripetizioni e il test KS contro Gamma(k, λ)`,
    cols: { k: 'k', mean: 'Media', theoryMean: 'k/λ', variance: 'Varianza', theoryVariance: 'k/λ²', D: 'D del KS', p: 'p' },
    result: (o, lambda) => `T_${o.k}: media ${IT.num(o.mean, 4)} contro k/λ = ${IT.num(o.theoryMean, 4)}, varianza ${IT.num(o.variance, 4)} contro k/λ² = ${IT.num(o.theoryVariance, 4)}; distanza KS da Gamma(${o.k}; ${IT.plain(lambda)}) D = ${IT.num(o.ks.D, 4)}, p = ${IT.p(o.ks.p, o.ks.log10p)} (${verdictIt(o.ks.p)} al 5%).`,
    multiple: (orders) => {
      const rejected = orders.filter((o) => o.ks.p < SIGNIFICANCE);
      const smallest = Math.min(...orders.map((o) => o.ks.p));
      const bonferroni = Math.min(1, smallest * orders.length);
      const head = rejected.length
        ? `Al 5% ${rejected.length === 1 ? `uno dei ${orders.length} test rifiuta (k = ${rejected[0].k})` : `${rejected.length} dei ${orders.length} test rifiutano (k = ${listOf(rejected.map((o) => String(o.k)), 'e')})`}, benché ogni ipotesi sia vera per costruzione.`
        : `Al 5% nessuno dei ${orders.length} test rifiuta.`;
      return `${head} Con ${orders.length} test al 5% ci si aspettano in media ${IT.num(0.05 * orders.length, 2)} rifiuti falsi, e la probabilità di almeno uno è vicina a 1 - 0,95^${orders.length} = ${IT.pct(1 - 0.95 ** orders.length, 0)} (un po' meno qui, perché i test usano le stesse ripetizioni). Alla domanda sull'intera famiglia risponde la correzione di Bonferroni: il p-value più piccolo per il numero dei test, ${IT.p(smallest)} × ${orders.length} = ${IT.p(bonferroni)}, ${bonferroni < SIGNIFICANCE ? 'che rifiuta ancora' : 'che non rifiuta'}.`;
    },
  },
  counts: {
    theorem: 'Teorema. N(t) ~ Poisson(λt): media e varianza valgono entrambe λt, e il rapporto varianza/media, l\'indice di dispersione, vale 1.',
    proof: 'Dimostrazione dalla definizione C, con la dualità di 1.4: P(N(t) = n) = P(T_n ≤ t) - P(T_(n+1) ≤ t) = [1 - Σ_(j<n) ...] - [1 - Σ_(j≤n) ...] = e^(-λt)(λt)^n/n!. Quindi la definizione C dà la definizione A, e le tre definizioni chiudono il cerchio.',
    uniformTheorem: 'Teorema. Dato N(T) = n, i tempi di arrivo T_1 < ... < T_n sono distribuiti come le statistiche d\'ordine di n tempi indipendenti uniformi su (0, T).',
    uniformProof: `Dimostrazione. Dalla densità congiunta di 1.4, l'evento {T_1 ∈ dt_1, ..., T_n ∈ dt_n, N(T) = n} ha densità λ^n e^(-λ t_n) · e^(-λ(T - t_n)) = λ^n e^(-λT) su 0 < t_1 < ... < t_n < T (l'ultimo fattore: nessun arrivo in (t_n, T]). Divisa per P(N(T) = n) = e^(-λT)(λT)^n/n!, dà n!/T^n sull'insieme ordinato: la densità di n uniformi ordinate. È costante, quindi il processo non mette arrivi in posti privilegiati, e il secondo modo di simulare di 1.2 è esatto.`,
    formulas: 'P(N(t) = n) = P(T_n ≤ t) - P(T_(n+1) ≤ t) = e^(-λt) (λt)^n / n!\nf(t_1, ..., t_n | N(T) = n) = n! / T^n   su 0 < t_1 < ... < t_n < T',
    tests: `I conteggi sono provati in due modi. Il χ² di Pearson confronta le frequenze dei valori di N(T) con le probabilità di Poisson, raggruppando le code finché ogni classe ne attende almeno 5. L'indice di dispersione di Fisher, Σ (N_j - N̄)²/N̄, è circa un χ² con R - 1 gradi di libertà quando i conteggi sono di Poisson, e si legge da entrambe le parti: conteggi troppo regolari sono sospetti quanto conteggi a raffiche.`,
    countsTitle: (lambda, T, R) => `N(${IT.int(T)}) in ${IT.int(R)} ripetizioni contro Poisson(${IT.num(lambda * T, 0)})`,
    uniformTitle: (n, T) => `I ${IT.int(n)} arrivi della traiettoria divisi per T = ${IT.int(T)}, contro la legge uniforme`,
    result: (r, lambda, T) => `N(T) nelle ripetizioni: media ${IT.num(r.dispersion.mean, 3)} e varianza ${IT.num(r.dispersion.variance, 3)} contro λT = ${IT.num(lambda * T, 0)}; indice di dispersione ${IT.num(r.dispersion.ratio, 4)}, p = ${IT.p(r.dispersion.p, r.dispersion.log10p)}; χ² = ${IT.num(r.fit.X2, 2)} con ${r.fit.df} gradi di libertà, p = ${IT.p(r.fit.p, r.fit.log10p)} (${verdictIt(r.fit.p)} al 5%).`,
    uniformResult: (u) => `Gli arrivi della traiettoria, divisi per T, contro la legge uniforme: distanza KS D = ${IT.num(u.ks.D, 4)} con n = ${IT.int(u.n)}, p = ${IT.p(u.ks.p, u.ks.log10p)} (${verdictIt(u.ks.p)}).`,
  },
  tryBuild: {
    intro: [
      `La definizione B in pratica: passi di durata dt = p/λ, in ciascuno un arrivo con probabilità p, indipendentemente. Il conteggio in (0, T] è allora binomiale, Bin(n, p) con n = λT/p passi e media np = λT, e l'interarrivo è dt per un numero geometrico di passi. Al diminuire di p la binomiale diventa Poisson (il teorema limite di Poisson, 1837) e l'interarrivo geometrico diventa esponenziale: il processo dei lanci di moneta diventa il processo di Poisson.`,
      `Il cursore cambia p. Il primo grafico mostra i conteggi di molte griglie contro le probabilità di Poisson e della binomiale, il secondo gli interarrivi di una griglia contro Exp(λ) (ingrandite vicino a 0 per vedere i gradini), il terzo quanto la griglia dista dal processo per ogni p: la distanza in variazione totale fra le due leggi del conteggio, il suo limite superiore di Barbour e Hall (1984), e la massima distanza fra le funzioni di ripartizione degli interarrivi. Ogni distanza scende in proporzione a p.`,
    ],
    pLabel: (p, dt) => `Probabilità di un arrivo in un passo p = ${IT.plain(p)} (passo dt = ${IT.sig(dt, 3)} s)`,
    countsTitle: (n, p, R) => `Il conteggio di ${IT.int(R)} griglie di ${IT.int(n)} passi con p = ${IT.plain(p)}, contro Poisson e Bin(${IT.int(n)}; ${IT.plain(p)})`,
    gapsTitle: (dt) => `Gli interarrivi di una griglia (multipli di dt = ${IT.sig(dt, 3)} s) contro Exp(λ)`,
    distancesTitle: (lambdaT) => `Quanto la griglia dista dal processo, per λT = ${IT.num(lambdaT, 0)}`,
    tableTitle: 'Le distanze, p per p',
    cols: { p: 'p', n: 'Passi n', tv: 'Variazione totale', bound: 'Limite di Barbour-Hall', gap: 'Interarrivi: distanza KS' },
    formulas: 'conteggio:    Bin(n, p) con n = λT/p   →   Poisson(λT)   per p → 0\nd_TV(Bin(n, p), Poisson(np)) ≤ p (1 - e^(-np))   (Barbour e Hall, 1984)\ninterarrivo:  dt · Geom(p),  P(X > x) = (1 - p)^floor(x/dt)   →   e^(-λx)',
    readout: (g, d) => `Con p = ${IT.plain(g.p)}: ${IT.int(g.n)} passi; variazione totale fra Bin(n, p) e Poisson(λT) ${IT.sig(g.tv, 3)} (limite ${IT.sig(g.barbourHall, 3)}); massima distanza fra le funzioni di ripartizione degli interarrivi ${IT.sig(g.gap, 3)}. I ${IT.int(g.R)} conteggi hanno media ${IT.num(d.mean, 2)} e varianza ${IT.num(d.variance, 2)}, contro np(1 - p) = ${IT.num(g.mu * (1 - g.p), 2)} per la binomiale e λT = ${IT.num(g.mu, 0)} per Poisson: la varianza binomiale è più piccola del fattore 1 - p, che tende a 1.`,
  },
  superposition: {
    intro: `Due risultati fanno del processo di Poisson il modello del traffico di rete per un rilevatore di intrusioni. La sovrapposizione: il traffico benigno e un attacco, ciascuno di Poisson e indipendente dall'altro, si sommano in un processo di Poisson. Il diradamento: gli arrivi di un processo di Poisson, ciascuno tenuto con probabilità p indipendentemente, formano un processo di Poisson di intensità pλ, e quelli scartati un altro processo di Poisson, indipendente dal primo.`,
    theorems: [
      `Sovrapposizione. Se N_1 e N_2 sono processi di Poisson indipendenti di intensità λ_1 e λ_2, N_1 + N_2 è un processo di Poisson di intensità λ_1 + λ_2, e ciascuno dei suoi arrivi viene dal secondo con probabilità λ_2/(λ_1 + λ_2), indipendentemente dagli altri. Dimostrazione: gli incrementi restano indipendenti e stazionari, e una somma di conteggi di Poisson indipendenti è di Poisson con la somma delle medie (la funzione generatrice e^(λ_1 t(s - 1)) e^(λ_2 t(s - 1)) = e^((λ_1 + λ_2) t(s - 1))). Il primo arrivo è il minimo di due esponenziali indipendenti: P(X_2 < X_1) = ∫ λ_2 e^(-λ_2 x) e^(-λ_1 x) dx = λ_2/(λ_1 + λ_2), la gara fra due esponenziali.`,
      `Diradamento. Se ogni arrivo di un processo di Poisson di intensità λ è tenuto con probabilità p, indipendentemente da tutto il resto, gli arrivi tenuti e gli altri sono due processi di Poisson indipendenti di intensità pλ e (1 - p)λ. Dimostrazione: dato N(t) = n, i tenuti sono Bin(n, p), quindi P(N_A = a, N_B = b) = e^(-λt)(λt)^(a+b)/(a+b)! · C(a+b, a) p^a (1 - p)^b = [e^(-pλt)(pλt)^a/a!] · [e^(-(1-p)λt)((1-p)λt)^b/b!]: la legge congiunta si fattorizza, quindi i due conteggi sono indipendenti e di Poisson.`,
      `La parola "indipendentemente" è tutto il teorema. Un campionatore che tiene un pacchetto ogni n, come fanno alcuni esportatori di flussi, dirada in modo deterministico: i suoi interarrivi sono somme di n esponenziali, Gamma(n, λ), con coefficiente di variazione 1/√n invece di 1, e i suoi conteggi si muovono insieme agli altri. Il grafico dei conteggi lo mostra: il diradamento casuale dà una nuvola senza pendenza, quello regolare una retta.`,
    ],
    formulas: 'N_1 + N_2 ~ PP(λ_1 + λ_2),   P(primo arrivo da N_2) = λ_2/(λ_1 + λ_2)\ndiradamento con p:  N_A ~ PP(pλ),  N_B ~ PP((1 - p)λ),  N_A indipendente da N_B\nuno ogni n:         interarrivi ~ Gamma(n, λ),   cv = 1/√n',
    benignLabel: (v) => `Traffico benigno λ_1: ${IT.plain(v)} al secondo`,
    attackLabel: (v) => `Attacco λ_2: ${IT.plain(v)} al secondo`,
    pLabel: (p) => `Diradamento: tenuto con probabilità p = ${IT.plain(p)}, oppure uno ogni ${IT.int(Math.round(1 / p))}`,
    newDraw: 'Altre traiettorie',
    superTitle: (a, b) => `Il traffico benigno (${IT.plain(a)}/s), l'attacco (${IT.plain(b)}/s) e la loro somma, come conteggi`,
    mergedTitle: (rate) => `Gli interarrivi della somma contro la densità di Exp(${IT.plain(rate)})`,
    thinTitle: (p, R) => `${IT.int(R)} ripetizioni: arrivi tenuti contro arrivi scartati, a caso con p = ${IT.plain(p)} e uno ogni ${IT.int(Math.round(1 / p))}`,
    tableTitle: 'Le verifiche dei due teoremi',
    cols: { check: 'Che cosa si verifica', value: 'Misurato', theory: 'Teoria', p: 'p' },
    rows: {
      merged: 'Interarrivi della somma contro Exp(λ_1 + λ_2), distanza KS',
      rejections: (R) => `Test KS della somma che rifiutano al 5%, in ${IT.int(R)} ripetizioni`,
      share: 'Quota di attacchi fra gli arrivi della traiettoria',
      first: (R) => `Primo arrivo da un attacco, in ${IT.int(R)} ripetizioni`,
      counts: (R) => `Conteggi della somma in ${IT.int(R)} ripetizioni, χ² contro Poisson`,
      random: 'Diradamento casuale: interarrivi contro Exp(pλ), distanza KS',
      regular: 'Uno ogni n: interarrivi contro Exp(pλ), distanza KS',
      cvRandom: 'Diradamento casuale: coefficiente di variazione degli interarrivi',
      cvRegular: 'Uno ogni n: coefficiente di variazione degli interarrivi',
      corrRandom: 'Diradamento casuale: correlazione fra conteggi tenuti e scartati',
      corrRegular: 'Uno ogni n: correlazione fra conteggi tenuti e scartati',
    },
    result: (s, r, t, c) => `La traiettoria della somma ha ${IT.int(s.times.length)} arrivi, ${IT.int(s.attack.length)} dei quali di attacco (${IT.pct(s.share)} contro ${IT.pct(s.expected)}). I suoi interarrivi contro Exp(${IT.plain(s.rate)}): D = ${IT.num(s.ks.D, 4)}, p = ${IT.p(s.ks.p, s.ks.log10p)}${s.ks.p < SIGNIFICANCE ? `: questa traiettoria è una di quelle, ${art('il', IT.pct(SIGNIFICANCE, 0))} delle volte, che rifiutano un'ipotesi vera, come mostrano i ${IT.int(r.mergedRejections)} rifiuti su ${IT.int(r.R)} ripetizioni (${IT.pct(r.mergedRejections / r.R)})` : ''}. Il primo arrivo è un attacco ${art('nel', IT.pct(r.share))} delle ripetizioni, contro λ_2/(λ_1 + λ_2) = ${IT.pct(r.expected)}. Diradamento casuale con p = ${IT.plain(c.p)}: interarrivi con coefficiente di variazione ${IT.num(t.cvRandom, 3)}, p del KS = ${IT.p(t.ksRandom.p, t.ksRandom.log10p)}, conteggi correlati ${IT.num(r.random.m.r, 3)}; uno ogni ${IT.int(t.every)}: coefficiente di variazione ${IT.num(t.cvRegular, 3)} contro 1/√${IT.int(t.every)} = ${IT.num(1 / Math.sqrt(t.every), 3)}, p del KS = ${IT.p(t.ksRegular.p, t.ksRegular.log10p)}, conteggi correlati ${IT.num(r.regular.m.r, 3)}.`,
    security: `Per un rilevatore questo vuol dire due cose. L'intensità degli allarmi di una miscela è la somma delle intensità, quindi un attacco si vede come un aumento dell'intensità prima che una singola connessione sembri sbagliata; e un campione casuale del traffico conserva la struttura di Poisson su cui si basano i test, mentre un campione di un pacchetto ogni n no.`,
  },
  lab: {
    intro: [
      `Gli arrivi simulati sono di Poisson per costruzione. E quelli veri? La mia tesina ha usato un piccolo laboratorio: venti host benigni che contattano server web e uno scanner che esegue nmap con i modelli di temporizzazione -T4 (aggressivo) e -T1 (furtivo), catturati al gateway e trasformati da Zeek in registri delle connessioni. Qui gli arrivi di quei registri sono messi alla prova di 1.3.`,
      `Come è stato prodotto il traffico conta. Ogni host benigno contatta 200 server web uno dopo l'altro: apre una connessione, aspetta che riesca o che fallisca (una destinazione su cinque non esiste, e il timeout è di 1 secondo), poi fa una pausa di durata uniforme fra 10 e 50 millisecondi. nmap -T4 manda le sue sonde a raffiche parallele; -T1 aspetta ${T1_DELAY} secondi fra una sonda e la successiva. Nessuno dei tre è un processo di Poisson, e i test dovrebbero vederlo.`,
    ],
    streamLabel: 'Flusso',
    hostLabel: 'Host',
    palm: (f) => `Il traffico unito di molti host è un caso di un risultato classico (Palm, 1943; Khintchine, 1955): la sovrapposizione di molti flussi indipendenti e radi, qualunque sia la legge dei loro interarrivi, tende a un processo di Poisson. Finché tutti i ${f.hosts} host sono attivi, da ${IT.num(f.from, 2)} a ${IT.num(f.to, 2)} secondi, gli interarrivi uniti hanno coefficiente di variazione ${IT.num(f.active.cv, 3)}, vicino all'1 di Poisson, contro valori fra ${IT.num(f.cvMin, 2)} e ${IT.num(f.cvMax, 2)} per un singolo host. Sull'intera cattura vale ${IT.num(f.merged.cv, 2)}, perché gli host finiscono uno dopo l'altro fino a ${IT.num(f.end, 2)} secondi e l'intensità cala con loro: un processo la cui intensità cambia nel tempo non è un processo di Poisson, anche quando ogni suo tratto è vicino a esserlo. Anche finché sono tutti attivi l'intensità non è del tutto costante: circa ${IT.int(f.rateStart)} connessioni al secondo nei primi due secondi, quando i ${f.hosts} host partono insieme, e ${IT.int(f.rateRest)} dopo. Con ${IT.int(f.active.n)} interarrivi, i test vedono differenze così piccole.`,
    estimated: `Una cautela. L'intensità dei dati veri non è nota: la si stima come 1/media, e il test KS con un parametro stimato dagli stessi dati è troppo indulgente se letto con la legge di Kolmogorov (la sua statistica viene più piccola). Il p-value giusto è quello di Lilliefors (1969): la legge di D con l'intensità stimata, che non dipende dall'intensità, ottenuta qui simulando ${IT.int(LILLIEFORS_B)} campioni esponenziali della stessa numerosità. Con ${IT.int(LILLIEFORS_B)} campioni il p-value più piccolo che può dare è ${IT.p(1 / (LILLIEFORS_B + 1))}.`,
    histTitle: (name) => `${name}: gli interarrivi contro l'esponenziale con la stessa media, fino al 99° percentile`,
    qqTitle: (name) => `${name}: grafico quantile-quantile contro l'esponenziale stimata, fino al 99° percentile`,
    rateTitle: (name) => `${name}: arrivi al secondo in 40 finestre, contro l'intensità media`,
    tableTitle: `Ogni flusso contro il modello esponenziale`,
    cols: { stream: 'Flusso', n: 'n', mean: 'Media (s)', cv: 'CV', short: '< media/10', D: 'D', p: 'p, λ nota', lilliefors: 'p, Lilliefors', lb: 'p, Ljung-Box' },
    tableNote: (expected) => `n: gli interarrivi; media: l'interarrivo medio; CV: il coefficiente di variazione (1 per Poisson); < media/10: la quota di interarrivi più brevi di un decimo della media (${IT.pct(expected)} per un'esponenziale); D: la distanza KS dall'esponenziale con la stessa media; p con λ nota: il p-value della legge di Kolmogorov, troppo indulgente qui; p di Lilliefors: quello giusto, con λ stimata; p di Ljung-Box: l'autocorrelazione fino al ritardo 10.`,
    result: (row, l, name) => `${name}: ${IT.int(row.n)} interarrivi con media ${IT.sig(row.mean, 4)} s; coefficiente di variazione ${IT.num(row.cv, 3)} contro 1 per Poisson; interarrivi più brevi di un decimo della media ${IT.pct(row.shortShare)} contro ${IT.pct(row.shortExpected)}; distanza KS dall'esponenziale stimata ${IT.num(row.ks.D, 4)}${l ? `, p di Lilliefors = ${IT.p(l.p)} (${l.above} dei ${IT.int(l.B)} campioni simulati sono arrivati altrettanto lontano)` : ''}; p di Ljung-Box = ${IT.p(row.lb.p, row.lb.log10p)}.`,
    reading: (f) => `Ogni flusso rifiuta il modello esponenziale, ciascuno per una ragione che si vede. Gli host benigni hanno coefficienti di variazione fra ${IT.num(f.cvMin, 2)} e ${IT.num(f.cvMax, 2)}. La maggior parte dei loro interarrivi è la pausa di 10-50 millisecondi più una connessione breve; fra ${f.longMin} e ${f.longMax} per host durano circa un secondo (i contatti a un indirizzo inesistente che hanno aspettato il timeout: gli altri falliscono subito, perché il gateway risponde che l'indirizzo è irraggiungibile); nessuno è più breve di ${IT.num(1000 * f.minGap, 1)} millisecondi. Quindi gli interarrivi brevi sono troppo pochi (sotto un decimo della media: fra ${art('il', IT.pct(f.shortMin))} e ${art('il', IT.pct(f.shortMax))}, contro ${art('il', IT.pct(f.shortExpected))} di un'esponenziale) e quelli lunghi troppi. Lo scanner è l'opposto nei suoi due modi. Con -T4 manda le sonde a raffiche: ${art('il', IT.pct(f.t4.shortShare))} dei suoi interarrivi è sotto un decimo della media, e il coefficiente di variazione è ${IT.num(f.t4.cv, 2)}. Con -T1 segue un orologio: dei suoi ${f.t1n} interarrivi, ${f.t1multiples[0]} sono di ${T1_DELAY} secondi, ${f.t1multiples[1]} di ${2 * T1_DELAY} e ${f.t1multiples[2]} di ${3 * T1_DELAY}, a meno di 50 millisecondi, e ${f.t1near0} sono più brevi di un millisecondo (sonde mandate insieme); il suo coefficiente di variazione è ${IT.num(f.t1.cv, 2)}, sotto l'1 di un processo di Poisson.`,
    security: `Ecco perché un test degli interarrivi è un rilevatore. Uno scanner che si nasconde dietro un'intensità bassa, come fa -T1, si tradisce con il suo orologio: i suoi interarrivi sono multipli del suo ritardo, e il test degli interarrivi rifiuta il modello esponenziale con poche decine di essi, benché una connessione ogni ${T1_DELAY} secondi stia sotto qualunque soglia sull'intensità. Il traffico a raffiche, all'opposto, è quello che il classico studio di Paxson e Floyd (1995) ha trovato nelle reti geografiche: gli arrivi delle sessioni degli utenti sono vicini a Poisson, le connessioni e i pacchetti al loro interno no.`,
    citation: `Dati: ${LAB.thesis}. La tesina, il suo PDF e il suo zip sono all'indirizzo ${LAB.url}; i registri sono i file di Zeek data/lab/benign/conn.log, data/lab/nmap-T4/conn.log e data/lab/nmap-T1/conn.log dello zip, letti nella pagina con le loro impronte SHA-256.`,
    thesisLink: 'La tesina (PDF, zip e codice)',
    zipLink: 'Lo zip della tesina',
    files: (f) => Object.values(f).map((v) => `${v.path}: ${IT.int(v.connections)} connessioni, SHA-256 ${v.sha256.slice(0, 16)}...`),
    pending: 'Si stanno simulando i p-value di Lilliefors...',
  },
  cauchy: {
    intro: `La parte 1.B chiede di dimostrare la disuguaglianza di Cauchy-Schwarz, che serve alla normalizzazione di r, e se si vuole la sua generalizzazione, la disuguaglianza di Hölder. Per vettori x, y di R^n, con il prodotto scalare x·y = x_1 y_1 + ... + x_n y_n e la norma ‖x‖ = √(x·x):`,
    theorem: `Teorema (Cauchy-Schwarz). |x·y| ≤ ‖x‖ ‖y‖, con l'uguaglianza se e solo se x e y sono linearmente dipendenti, cioè se uno dei due è un multiplo dell'altro.`,
    proofsIntro: `Tre dimostrazioni, ciascuna con un'idea che torna più avanti: un polinomio di secondo grado che non diventa mai negativo, una proiezione ortogonale, una somma di quadrati.`,
    formulas: `Dimostrazione 1 (il discriminante, l'idea di Schwarz).
Se y = 0 i due lati valgono 0. Altrimenti, per ogni t reale,
   q(t) = ‖x - t y‖² = ‖y‖² t² - 2 (x·y) t + ‖x‖² ≥ 0.
Una parabola con il coefficiente di t² positivo che non scende mai sotto
lo zero ha al più una radice reale, quindi il suo discriminante non è
positivo:
   Δ/4 = (x·y)² - ‖x‖² ‖y‖² ≤ 0,   cioè   |x·y| ≤ ‖x‖ ‖y‖.
Uguaglianza: Δ = 0, cioè q(t*) = ‖x - t* y‖² = 0 per un t*, cioè x = t* y.

Dimostrazione 2 (la proiezione). Con y ≠ 0 siano t* = x·y / ‖y‖² e
z = x - t* y. Allora z·y = x·y - t* ‖y‖² = 0: z è ortogonale a y, e
x = t* y + z. Per Pitagora
   ‖x‖² = t*² ‖y‖² + ‖z‖² = (x·y)² / ‖y‖² + ‖z‖² ≥ (x·y)² / ‖y‖²,
che è la disuguaglianza; l'uguaglianza vale quando z = 0. È lo stesso t*
che rende minima q(t): la retta dei minimi quadrati per l'origine, con y
come regressore e x come risposta, e ‖z‖² = q(t*) la sua somma dei
quadrati dei residui.

Dimostrazione 3 (l'identità di Lagrange). Sviluppando i prodotti,
   ‖x‖² ‖y‖² - (x·y)² = Σ_i Σ_j (x_i² y_j² - x_i y_i x_j y_j)
                      = ½ Σ_i Σ_j (x_i y_j - x_j y_i)²
                      = Σ_(i<j) (x_i y_j - x_j y_i)²,
una somma di quadrati, quindi non negativa. Vale 0 solo se tutti i minori
x_i y_j - x_j y_i sono nulli, cioè se x e y sono proporzionali. Per n = 2
c'è un solo termine, (x_1 y_2 - x_2 y_1)²: l'area del parallelogramma di
x e y, al quadrato.`,
    after: (f) => [
      `Le prime due dimostrazioni non guardano le coordinate: usano solo che x·y è bilineare e simmetrico e che x·x ≥ 0. Per questo la disuguaglianza vale in ogni spazio con un prodotto interno, e anche con un prodotto solo semidefinito positivo. Per le funzioni di quadrato integrabile diventa (∫ f g)² ≤ ∫ f² ∫ g², la forma di Bunyakovsky e di Schwarz; per le variabili aleatorie con momento secondo finito, con il prodotto E[XY], diventa E[XY]² ≤ E[X²] E[Y²]; applicata a X - E[X] e Y - E[Y], con il prodotto Cov(X, Y), diventa Cov(X, Y)² ≤ Var(X) Var(Y). Quest'ultima è la forma che normalizza r (1.9).`,
      `Sui dati della pagina: i logaritmi dei byte inviati e ricevuti delle ${IT.int(f.n)} connessioni di NSL-KDD, presi come due vettori x e y con ${IT.int(f.n)} coordinate, hanno x·y = ${IT.sig(f.dot, 6)} e ‖x‖ ‖y‖ = ${IT.sig(f.normX * f.normY, 6)}: il rapporto |x·y|/(‖x‖ ‖y‖) vale ${IT.num(f.cosine, 4)}. Tolte le medie, lo stesso rapporto è r = ${IT.num(f.r, 4)}. Cauchy-Schwarz limita entrambi; il primo è più grande perché due vettori con le coordinate tutte non negative formano sempre un angolo di al più 90 gradi, anche quando le due variabili sono poco legate.`,
    ],
  },
  tryVectors: {
    intro: [
      `Trascinate le punte di x e di y. Le coordinate stanno su una griglia di quarti, così ogni prodotto qui sotto è esatto. La regione colorata è il parallelogramma di x e y: la sua area al quadrato è ‖x‖² ‖y‖² - (x·y)², quanto manca all'uguaglianza. Il grafico sotto è la parabola q(t) = ‖x - t y‖² della prima dimostrazione: non scende mai sotto lo zero, e lo tocca solo quando x e y sono allineati, cioè quando il parallelogramma diventa piatto.`,
      'Da tastiera, con il disegno selezionato: le frecce spostano la punta scelta di un quarto, Pagina su e Pagina giù scelgono l\'altro vettore.',
    ],
    canvasLabel: 'Due vettori del piano da trascinare: frecce per spostare la punta scelta, Pagina su e Pagina giù per scegliere l\'altro vettore',
    names: { x: 'coordinata 1', y: 'coordinata 2' },
    handle: (id, x, y) => `${id} = (${IT.plain(x)}; ${IT.plain(y)})`,
    parabolaTitle: 'q(t) = ‖x - t y‖², la parabola della prima dimostrazione',
    readout: (f, x, y) => {
      if (f.xx === 0) return `x è il vettore nullo: x·y = 0 = ‖x‖ ‖y‖, l'uguaglianza vale (x = 0 y), e q(t) = ‖y‖² t² tocca lo zero in t = 0.`;
      const det = x[0] * y[1] - x[1] * y[0];
      const head = `x·y = ${IT.plain(f.dot)} e ‖x‖ ‖y‖ = ${IT.short(f.product, 5)}`;
      if (f.gap === 0) return `${head}: x e y sono allineati, |x·y| = ‖x‖ ‖y‖ e cos θ = ${IT.num(f.cos, 0)}. Il parallelogramma è piatto e q(t) tocca lo zero in t* = ${IT.short(f.t, 5)}: x = t* y.`;
      return `${head}: |x·y| < ‖x‖ ‖y‖, e il loro rapporto è cos θ = ${IT.num(f.cos, 4)} (θ = ${IT.num(f.angle, 1)}°). ‖x‖² ‖y‖² - (x·y)² = ${IT.plain(f.xx * f.yy)} - ${IT.plain(f.dot * f.dot)} = ${IT.plain(f.gap)} = (x_1 y_2 - x_2 y_1)² = ${det < 0 ? `(${IT.plain(det)})` : IT.plain(det)}², l'area del parallelogramma al quadrato. q(t) ha il minimo ‖z‖² = ${IT.short(f.least, 5)} in t* = ${IT.short(f.t, 5)}.`;
    },
    reset: 'Torna ai vettori di partenza',
  },
  normalization: {
    intro: `Il coefficiente di Pearson è r = S_xy/√(S_xx S_yy), con S_xy = Σ (x_i - x̄)(y_i - ȳ), S_xx = Σ (x_i - x̄)² e S_yy = Σ (y_i - ȳ)². Sono prodotti scalari dei vettori centrati u = (x_1 - x̄, ..., x_n - x̄) e v = (y_1 - ȳ, ..., y_n - ȳ): S_xy = u·v, S_xx = ‖u‖², S_yy = ‖v‖². Quindi r = u·v/(‖u‖ ‖v‖) è il coseno dell'angolo fra u e v, e Cauchy-Schwarz dice esattamente che -1 ≤ r ≤ 1. È la normalizzazione di cui parla la consegna: dividere la covarianza per il prodotto delle deviazioni standard porta il numero in [-1, 1], e i due estremi hanno un significato preciso.`,
    formulas: `r = u·v / (‖u‖ ‖v‖) = cos θ,     |r| ≤ 1     (Cauchy-Schwarz per u e v)
|r| = 1  ⟺  v = t u per un t ≠ 0  ⟺  y_i = ȳ + t (x_i - x̄) per ogni i:
           i punti stanno su una retta, crescente se r = 1,
           decrescente se r = -1
SSE = Σ (y_i - a - b x_i)² = S_yy (1 - r²) = ‖z‖²,   z = v - t* u
           (la dimostrazione 2): 1 - r² è la parte di ‖v‖² che la
           proiezione su u non spiega
Nella popolazione: Cov(X, Y)² ≤ Var(X) Var(Y), quindi |ρ| ≤ 1.`,
    triangles: `Il caso di uguaglianza è il punto: r = ±1 non vuol dire "molto correlati", vuol dire che i punti stanno esattamente su una retta. E l'identità di Lagrange dice di più: dice quanto manca all'uguaglianza, come una somma di termini con un significato geometrico.`,
    trianglesFormulas: `Lagrange sui vettori centrati:
   S_xx S_yy - S_xy²
      = Σ_(i<j) ((x_i - x̄)(y_j - ȳ) - (x_j - x̄)(y_i - ȳ))²
      = Σ_(i<j) (2 A_Gij)²,
   con A_Gij l'area del triangolo che ha per vertici il baricentro
   G = (x̄, ȳ) e i punti i e j.
Cauchy-Binet sulla matrice M = [1, x, y] di n righe:
   det(M'M) = n (S_xx S_yy - S_xy²) = Σ_(i<j<k) det(M_ijk)²
            = Σ_(i<j<k) (2 A_ijk)²,
   con A_ijk l'area del triangolo dei punti i, j, k
   (M_ijk: le righe i, j, k di M).
Quindi
   1 - r² = Σ_(i<j<k) (2 A_ijk)² / (n S_xx S_yy)
          = Σ_(i<j) (2 A_Gij)² / (S_xx S_yy):
r = ±1 esattamente quando tutti i triangoli sono piatti.`,
    anscombe: `Il quartetto di Anscombe è costruito apposta: quattro insiemi di 11 punti con la stessa r alla terza cifra e forme diverse. Le aree dei loro 165 triangoli sono diverse, ma la somma dei quadrati è quasi la stessa nei quattro insiemi, perché lo sono r, S_xx e S_yy; e l'identità di Cauchy-Binet vale cifra per cifra, verificata in aritmetica esatta sulle cifre decimali dei dati.`,
    tableTitle: 'Il quartetto di Anscombe in triangoli',
    cols: { set: 'Insieme', r: 'r', oneMinus: '1 - r²', sum: 'Σ (2A)²', denominator: 'n S_xx S_yy', ratio: 'Σ (2A)² / (n S_xx S_yy)', exact: 'Esatta' },
    exact: (a, b) => `${a ? 'sì' : 'no'}, ${b ? 'sì' : 'no'}`,
    tableNote: `Σ (2A)²: la somma dei quadrati del doppio delle aree dei 165 triangoli dei punti presi a tre a tre; esatta: le due identità (Cauchy-Binet e Lagrange con il baricentro) verificate sui numeri interi, con le cifre decimali dei dati.`,
    lawIntro: `Che cosa vuol dire un valore di r dipende da n. Se X e Y sono normali e indipendenti, r ha una legge esatta (Fisher, 1915), la stessa che sta dietro il test di r = 0:`,
    lawFormulas: `f_n(r) = (1 - r²)^((n - 4)/2) / B(1/2, (n - 2)/2),     -1 < r < 1
equivalentemente  (1 + r)/2 ~ Beta(n/2 - 1, n/2 - 1),
oppure            t = r √(n - 2) / √(1 - r²) ~ t di Student
                  con n - 2 gradi di libertà;
E[r] = 0,   Var(r) = 1/(n - 1).
Per n = 4 la densità è costante, 1/2: r è uniforme su (-1, 1).`,
    lawWhy: `Il caso n = 4 ha una ragione geometrica. Centrati, u e v stanno nel sottospazio di dimensione n - 1 ortogonale a (1, ..., 1), e se Y è normale con varianza costante, la direzione di v è uniforme sulla sfera di quel sottospazio, indipendente da u. Allora r è il coseno fra una direzione fissa e una uniforme, cioè una coordinata di un punto uniforme sulla sfera; per n = 4 la sfera è quella di R³, e per il teorema della cappelliera di Archimede (l'area di una fascia della sfera fra due piani paralleli dipende solo dalla loro distanza) quella coordinata è uniforme su (-1, 1). Con più punti la sfera ha più dimensioni e la legge si stringe intorno a 0.`,
    sizeLabel: 'Numero di coppie n',
    chartTitle: (n, R) => `r di n = ${n} coppie indipendenti, ${IT.int(R)} ripetizioni, contro la legge esatta`,
    chartNote: (R) => `Ogni ripetizione estrae n coppie di normali indipendenti dal flusso 'null-r' del generatore (prima le n x, poi le n y) e ne calcola r; il test KS confronta i ${IT.int(R)} valori con la funzione di ripartizione esatta.`,
    readout: (law) => `n = ${law.n}: la media dei ${IT.int(law.R)} valori di r è ${IT.num(law.mean, 4)} (0 in teoria), la varianza ${IT.num(law.variance, 4)} contro 1/(n - 1) = ${IT.num(law.theoryVariance, 4)}; la distanza KS dalla legge esatta è D = ${IT.num(law.ks.D, 4)}, p = ${IT.p(law.ks.p, law.ks.log10p)}.`,
    after: (p4, p30) => `La stessa legge, letta su un'altra scala, è quella della statistica t del test di indipendenza dell'Homework #8 e della 1.6. E dice che lo stesso r significa cose diverse: |r| ≥ 0,5 capita con probabilità ${IT.num(p4, 4)} con 4 coppie indipendenti, e con probabilità ${IT.num(p30, 4)} con 30.`,
  },
  tryTriangles: {
    intro: [
      `All'apertura i punti sono quelli dell'insieme I di Anscombe. Trascinateli: un clic su un posto vuoto aggiunge un punto, un doppio clic lo toglie (da ${LIMITS.points[0]} a ${EDITOR_MAX} punti). I triangoli che i punti formano a tre a tre sono disegnati così trasparenti che il colore si scurisce solo dove molti si sovrappongono; la somma dei quadrati delle loro aree, raddoppiate e divise per n S_xx S_yy, è 1 - r². Mettete i punti su una retta e i triangoli spariscono: r diventa ±1. Con "il baricentro" i triangoli sono quelli che ogni coppia di punti forma con G, e la somma si divide per S_xx S_yy.`,
      `Oltre ${TRIANGLES_EXACT_MAX} punti il disegno mostra i 2.300 triangoli più grandi e la verifica esatta si ferma; la somma resta su tutti.`,
    ],
    canvasLabel: 'I punti dei triangoli, da trascinare: frecce per spostare il punto scelto, Pagina su e Pagina giù per sceglierne un altro, + per aggiungerne uno, Canc per toglierlo',
    point: (i, x, y) => `Punto ${i + 1}: (${IT.plain(x)}; ${IT.plain(y)})`,
    modeLabel: 'Triangoli',
    modes: { triples: 'dei punti a tre a tre (Cauchy-Binet)', centroid: 'con il baricentro (Lagrange)' },
    summary: (t) => {
      if (!t) return `Servono almeno ${LIMITS.points[0]} punti.`;
      if (t.constant) return 'Una delle due coordinate ha un solo valore: r non esiste.';
      const what = t.centroid ? `I ${IT.int(t.count)} triangoli con il baricentro hanno Σ (2A)² = ${IT.sig(t.sum, 7)}; divisa per S_xx S_yy = ${IT.sig(t.denominator, 7)}` : `I ${IT.int(t.count)} triangoli hanno Σ (2A)² = ${IT.sig(t.sum, 7)}; divisa per n S_xx S_yy = ${IT.sig(t.denominator, 7)}`;
      const exact = t.exact === null ? `la verifica esatta si fa fino a ${TRIANGLES_EXACT_MAX} punti` : `in aritmetica esatta l'identità ${t.exact ? 'vale' : 'non vale'}`;
      return `n = ${IT.int(t.n)}: r = ${IT.num(t.r, 6)}, 1 - r² = ${IT.num(t.oneMinus, 6)}. ${what} dà ${IT.num(t.ratio, 6)}, lo stesso numero; il triangolo più grande ne fa da solo ${art('il', IT.pct(t.largestShare))}. ${exact[0].toUpperCase()}${exact.slice(1)}.`;
    },
    reset: 'Torna ad Anscombe I',
  },
  holder: {
    intro: `Cauchy-Schwarz misura x e y con la stessa norma, quella euclidea. Hölder li misura con due norme diverse, purché coniugate: per 1 ≤ p ≤ ∞ e q con 1/p + 1/q = 1 (q = ∞ se p = 1, e viceversa),`,
    formulas: `‖x‖_p = (|x_1|^p + ... + |x_n|^p)^(1/p),     ‖x‖_∞ = max |x_i|,
|x·y| ≤ Σ |x_i y_i| ≤ ‖x‖_p ‖y‖_q          (Rogers, 1888; Hölder, 1889).
p = q = 2 è Cauchy-Schwarz; p = 1, q = ∞ dice
|Σ x_i y_i| ≤ max |y_i| · Σ |x_i|.`,
    youngIntro: `La dimostrazione passa per una disuguaglianza fra due numeri, quella di Young:`,
    youngFormulas: `Per a, b ≥ 0 e 1 < p < ∞:   a b ≤ a^p/p + b^q/q,
uguale se e solo se a^p = b^q, cioè b = a^(p-1).
Prima dimostrazione (la concavità del logaritmo). Per a, b > 0,
   log(a^p/p + b^q/q) ≥ (1/p) log a^p + (1/q) log b^q = log(a b):
   la disuguaglianza di Jensen per il logaritmo, concavo, con i pesi 1/p
   e 1/q, uguale solo se a^p = b^q (il logaritmo è strettamente concavo).
Seconda dimostrazione (le aree). La curva s = t^(p-1) e la sua inversa
   t = s^(q-1) ((p - 1)(q - 1) = 1) separano due regioni:
   quella sotto la curva fino ad a ha area ∫_0^a t^(p-1) dt = a^p/p,
   quella alla sua sinistra fino a b ha area ∫_0^b s^(q-1) ds = b^q/q.
   Insieme coprono il rettangolo [0, a] x [0, b], di area a b, con un
   avanzo che si annulla solo se l'angolo (a, b) sta sulla curva.`,
    proofIntro: `Da Young a Hölder basta una normalizzazione, e il caso di uguaglianza dice qual è il vettore che rende vera l'uguaglianza:`,
    proofFormulas: `Se x = 0 o y = 0 non c'è nulla da dimostrare. Altrimenti si applica Young
ad a = |x_i| / ‖x‖_p e b = |y_i| / ‖y‖_q e si somma su i:
   Σ |x_i y_i| / (‖x‖_p ‖y‖_q)
      ≤ (1/p) Σ |x_i|^p / ‖x‖_p^p + (1/q) Σ |y_i|^q / ‖y‖_q^q
      = 1/p + 1/q = 1.
Uguaglianza: ogni Young è un'uguaglianza,
   |y_i|^q / ‖y‖_q^q = |x_i|^p / ‖x‖_p^p,
cioè |y_i| è proporzionale a |x_i|^(p-1); e |x·y| = Σ |x_i y_i| vuole i
segni di x_i y_i tutti uguali. Il vettore dell'uguaglianza con ‖y*‖_q = 1
è il duale di x:
   y*_i = sign(x_i) |x_i|^(p-1) / ‖x‖_p^(p-1),     x·y* = ‖x‖_p,
quindi ‖x‖_p = max { x·y : ‖y‖_q ≤ 1 }: la norma di ℓ^p è la norma
duale di quella di ℓ^q. (p = 1: y* = sign(x); p = ∞: y* = sign(x_k) e_k,
con k la coordinata più grande in valore assoluto.)`,
    consequencesIntro: `Tre conseguenze, tutte usate più avanti:`,
    consequences: `Minkowski, la disuguaglianza triangolare di ‖·‖_p (per questo è una norma):
   ‖x + y‖_p = max_(‖z‖_q ≤ 1) (x + y)·z
             ≤ max_z x·z + max_z y·z = ‖x‖_p + ‖y‖_p.
Il confronto fra le norme, per 1 ≤ p ≤ r ≤ ∞ in R^n:
   ‖x‖_r ≤ ‖x‖_p ≤ n^(1/p - 1/r) ‖x‖_r
   (la seconda è Hölder per |x|^p e 1, con l'esponente r/p).
Lyapunov, i momenti: per 0 < p < r, con le medie di potenza
   M_p = (Σ |x_i|^p / n)^(1/p),   M_p ≤ M_r,
   e per una variabile aleatoria (E|X|^p)^(1/p) ≤ (E|X|^r)^(1/r):
   Hölder con gli esponenti r/p e r/(r - p) applicato a |X|^p e a 1.
La log-convessità: log ‖x‖_(1/θ) è convessa in θ in [0, 1] (ancora
   Hölder), quindi il rapporto |x·y| / (‖x‖_p ‖y‖_q), letto in θ = 1/p,
   è log-concavo: ha un solo picco.`,
    meansText: (c) => `Le medie di potenza crescono con p, e il grafico le mostra divise per il massimo M_∞ per quattro colonne di NSL-KDD (byte e durate in logaritmo). Una colonna concentrata su pochi valori grandi parte bassa e sale tardi: la durata, nulla ${art('nel', IT.pct(c[0].zeros))} delle connessioni, ha M_1 pari ${art('al', IT.pct(c[0].ratios[8]))} del massimo; same_srv_rate, quasi sempre vicino al suo massimo 1, parte ${art('dal', IT.pct(c[3].ratios[8]))}. Nessuna curva scende: è Lyapunov.`,
    meansTitle: 'Le medie di potenza M_p / M_∞ di quattro colonne di NSL-KDD',
    meansTableTitle: 'Le medie di potenza, nei valori delle colonne',
    meansCols: { column: 'Colonna', m1: 'M_1', m2: 'M_2', m4: 'M_4', m16: 'M_16', max: 'M_∞ (massimo)', zeros: 'Zeri' },
    column: (c) => (['duration', 'src_bytes', 'dst_bytes'].includes(c) ? `log10(1 + ${c})` : c),
    ratioText: (rows, p0) => `Il grafico che segue mostra il rapporto |x·y|/(‖x‖_p ‖y‖_q) per i due vettori della 1.8 (i logaritmi dei byte inviati e ricevuti) in funzione di θ = 1/p. Sta sotto 1 per ogni p, come vuole Hölder, e ha un solo picco: in θ = 1/2 (p = q = 2) vale ${IT.num(rows[2].ratio, 4)}, il rapporto di Cauchy-Schwarz della 1.8; agli estremi, p = ∞ e p = 1, scende a ${IT.num(rows[5].ratio, 4)} e ${IT.num(rows[0].ratio, 4)}. La curva tratteggiata usa al posto di y il compagno di x per p0, y = |x|^(p0 - 1): per quella coppia Hölder con p = p0 è un'uguaglianza, e la curva tocca 1 proprio in θ = 1/p0 (all'apertura p0 = ${p0}). Trascinate la linea per cambiare p0.`,
    ratioTitle: (p0) => `Il rapporto di Hölder contro θ = 1/p, per i byte di NSL-KDD e per il compagno di p0 = ${IT.plain(p0)}`,
    tableTitle: 'Hölder e Minkowski sui byte di NSL-KDD',
    cols: { p: 'p', q: 'q', normX: '‖x‖_p', normY: '‖y‖_q', dot: '|x·y|', ratio: 'Rapporto', sum: '‖x + y‖_p', bound: '‖x‖_p + ‖y‖_p' },
    tableNote: `Una riga per ogni p: i due lati di Hölder e il loro rapporto, e i due lati di Minkowski. Il puntatore su una riga indica il suo punto nel grafico, e viceversa.`,
    security: (f) => [
      `In sicurezza la dualità di Hölder risponde a una domanda precisa. Un rivelatore lineare dà a una connessione z il punteggio s(z) = b + w·z e dà l'allarme quando s(z) > 0. Un attaccante può cambiare la sua connessione di un δ piccolo in qualche norma, ‖δ‖_p ≤ ε. Di quanto può abbassare il punteggio? Per Hölder w·δ ≥ -‖w‖_q ‖δ‖_p ≥ -ε ‖w‖_q, e il caso di uguaglianza dice qual è la mossa migliore: δ* = -ε y*, con y* il duale di w per la norma q. L'attacco riesce quindi se e solo se s(z) ≤ ε ‖w‖_q, e la distanza in norma ℓ^p della connessione dalla soglia è s(z)/‖w‖_q. Con p = ∞ (ogni coordinata cambia al più di ε) la mossa è δ* = -ε sign(w): è il "fast gradient sign method" di Goodfellow, Shlens e Szegedy (2015), esatto per un modello lineare; con p = 1 conviene spostare soltanto la coordinata con il peso più grande in valore assoluto.`,
      `Sui dati: un rivelatore lineare ai minimi quadrati sulle colonne standardizzate di NSL-KDD (byte e durate in logaritmo, l'allarme quando il valore adattato supera 1/2) riconosce ${IT.int(f.detectors.pair.detected)} attacchi su ${IT.int(f.detectors.pair.attacks)} con ${IT.int(f.detectors.pair.falseAlarms)} falsi allarmi usando due colonne, e ${IT.int(f.detectors.full.detected)} con ${IT.int(f.detectors.full.falseAlarms)} usando tutte le quattordici. Con quattordici colonne ‖w‖_1 = ${IT.num(f.full[0].normW, 3)} è molto più grande di ‖w‖_2 = ${IT.num(f.full[1].normW, 3)}: con ε = 0,5 deviazioni standard per colonna, l'attacco in norma ∞ fa passare ${art('il', IT.pct(f.full[0].half))} degli attacchi rilevati, quello in norma 2 ${art('il', IT.pct(f.full[1].half))}. È la spiegazione lineare di Goodfellow e colleghi: in molte dimensioni tanti cambiamenti piccoli, ciascuno sotto ε, si sommano lungo w.`,
      `Un limite da dire: lo spazio è quello delle caratteristiche standardizzate, non quello delle connessioni. Non ogni z è una connessione possibile (i byte non scendono sotto zero, un conteggio è intero) e un attacco vero deve restare un attacco: la disuguaglianza dà il caso peggiore per il rivelatore, non un attacco pronto da usare.`,
    ],
  },
  tryYoung: {
    intro: [
      `Lo slider sceglie p, e q = p/(p - 1), per i due disegni. A sinistra Young: trascinate l'angolo (a, b) del rettangolo. Le due aree colorate, a^p/p sotto la curva e b^q/q alla sua sinistra, lo coprono sempre; l'avanzo che esce dal rettangolo sparisce quando l'angolo tocca la curva s = t^(p-1), dove si aggancia.`,
      `A destra le sfere unitarie di ℓ^p (piena) e di ℓ^q (tratteggiata): x si muove sulla prima, y sulla seconda, e x·y non supera mai ‖x‖_p ‖y‖_q = 1. Il punto y* è il duale di x: lì vale l'uguaglianza, y vi si aggancia, e la retta y*·z = 1 tocca la palla di ℓ^p proprio in x lasciandola tutta da una parte. Con p = 2 le due sfere coincidono e y* è x stesso; con p = 1 e p = ∞ diventano un rombo e un quadrato.`,
      'Da tastiera, con un disegno selezionato: le frecce spostano il punto scelto, Pagina su e Pagina giù ne scelgono un altro.',
    ],
    pLabel: (p, q) => `p = ${p === Infinity ? '∞' : IT.plain(p)}, q = ${q === Infinity ? '∞' : IT.short(q, 4)}`,
    youngTitle: 'Young: a b ≤ a^p/p + b^q/q',
    ballsTitle: 'Le sfere unitarie di ℓ^p e di ℓ^q',
    youngLabel: "Il rettangolo di Young: trascinate l'angolo (a, b), o usate le frecce",
    ballsLabel: 'Le sfere di ℓ^p e di ℓ^q: trascinate x e y, frecce per spostare il punto scelto, Pagina su e Pagina giù per sceglierne un altro',
    corner: (a, b) => `Angolo (a; b) = (${IT.short(a, 4)}; ${IT.short(b, 4)})`,
    point: (id, v) => `${id} = (${IT.num(v[0], 3)}; ${IT.num(v[1], 3)})`,
    youngReadout: (y) => {
      if (y.p === 1) return `Con p = 1 la curva è la retta s = 1 e q = ∞: a b ≤ a finché b ≤ 1. Qui a b = ${IT.short(y.product, 4)} ≤ a = ${IT.short(y.a, 4)}, con l'uguaglianza per b = 1.`;
      if (y.p === Infinity) return `Con p = ∞ la curva è la retta t = 1 e q = 1: a b ≤ b finché a ≤ 1. Qui a b = ${IT.short(y.product, 4)} ≤ b = ${IT.short(y.b, 4)}, con l'uguaglianza per a = 1.`;
      const equal = y.gap <= 1e-12 * Math.max(1, y.bound);
      return `a = ${IT.short(y.a, 4)}, b = ${IT.short(y.b, 4)}: a b = ${IT.short(y.product, 4)} ${equal ? '=' : '<'} a^p/p + b^q/q = ${IT.short(y.left, 4)} + ${IT.short(y.right, 4)} = ${IT.short(y.bound, 4)}${equal ? ': l\'angolo sta sulla curva, b = a^(p-1), ed è l\'uguaglianza.' : `; l'avanzo è ${IT.short(y.gap, 3)}, e si annulla per b = a^(p-1) = ${IT.short(y.curve, 4)}.`}`;
    },
    ballsReadout: (b) => `x = (${IT.num(b.x[0], 3)}; ${IT.num(b.x[1], 3)}) con ‖x‖_p = 1, y = (${IT.num(b.y[0], 3)}; ${IT.num(b.y[1], 3)}) con ‖y‖_q = 1: x·y = ${IT.num(b.dot, 4)} ≤ ‖x‖_p ‖y‖_q = 1. ${b.equal ? 'y è il duale di x: x·y = 1, l\'uguaglianza.' : `Il duale di x è y* = (${IT.num(b.star[0], 3)}; ${IT.num(b.star[1], 3)}), con x·y* = 1.`}`,
  },
  tryAttack: {
    intro: [
      `Il piano mostra le connessioni di NSL-KDD su due colonne standardizzate, i byte ricevuti in logaritmo e dst_host_srv_count, le normali e gli attacchi, e la soglia del rivelatore lineare costruito su quelle due colonne: dalla parte delle connessioni con pochi byte ricevuti e poche connessioni allo stesso servizio scatta l'allarme. Trascinate la connessione dell'attaccante (il punto evidenziato), o scegliete un punto con un clic. La regione colorata intorno a lei è la palla di ℓ^p di raggio ε, la freccia è la mossa peggiore δ*, e la fascia è dove stanno gli allarmi che una mossa di quella misura cancella.`,
      `Cambiate la norma: la palla cambia forma e la freccia direzione, sempre verso il punto della palla più lontano lungo -w. Il grafico sotto conta, per ogni ε, la quota di attacchi rilevati che la mossa peggiore fa passare, con il rivelatore a due colonne (linee piene) e con quello a quattordici (tratteggiate): la linea verticale è la ε dello slider, e si trascina anche lei.`,
      'Da tastiera, con il piano selezionato: le frecce spostano la connessione.',
    ],
    canvasLabel: "Il piano dell'attacco: trascinate la connessione dell'attaccante, o usate le frecce",
    names: { x: 'log10(1 + dst_bytes), standardizzato', y: 'dst_host_srv_count, standardizzato' },
    pLabel: "Norma dell'attaccante",
    norms: { inf: 'ℓ^∞: ogni colonna di al più ε', two: 'ℓ^2: la distanza euclidea', one: 'ℓ^1: la somma dei cambiamenti' },
    epsLabel: (eps) => `ε = ${IT.num(eps, 2)} deviazioni standard`,
    handle: (z, s) => `Connessione in (${IT.num(z[0], 2)}; ${IT.num(z[1], 2)}): punteggio s = ${IT.num(s, 3)}`,
    readout: (a, share) => {
      const norm = a.q === Infinity ? '‖w‖_∞' : `‖w‖_${a.q}`;
      const head = `Connessione in (${IT.num(a.z[0], 2)}; ${IT.num(a.z[1], 2)}): punteggio s = ${IT.num(a.score, 3)}`;
      if (!a.alarm) return `${head}, sotto la soglia: nessun allarme da cancellare. Spostatela dalla parte degli allarmi.`;
      const verdict = a.evades ? `l'allarme sparisce` : `l'allarme resta`;
      return `${head}, allarme. Con ‖δ‖_${a.p === Infinity ? '∞' : a.p} ≤ ${IT.num(a.eps, 2)} la mossa peggiore abbassa s di ε ${norm} = ${IT.num(a.drop, 3)}, a ${IT.num(a.after, 3)}: ${verdict}. Serve ε ≥ s/${norm} = ${IT.num(a.distance, 3)}. Con questa ε la mossa peggiore fa passare ${art('il', IT.pct(share))} degli attacchi rilevati dal rivelatore a due colonne.`;
    },
    chartTitle: 'La quota di attacchi rilevati che la mossa peggiore fa passare, contro ε',
    tableTitle: 'Le norme dei pesi e le distanze dalla soglia',
    cols: { p: 'Norma', q: 'q', normPair: '‖w‖_q (2 colonne)', medianPair: 'ε mediana (2 colonne)', sharePair: (eps) => `Passano con ε = ${IT.num(eps, 2)} (2 colonne)`, normFull: '‖w‖_q (14 colonne)', medianFull: 'ε mediana (14 colonne)', shareFull: (eps) => `Passano con ε = ${IT.num(eps, 2)} (14 colonne)` },
    tableNote: `‖w‖_q: la norma duale dei pesi (q = 1 per p = ∞); ε mediana: la mediana di s/‖w‖_q fra gli attacchi rilevati, la misura dell'attacco che basta per metà di loro; passano: la quota degli attacchi rilevati che una mossa di misura ε porta sotto la soglia.`,
    reset: 'Torna alla connessione di partenza',
  },
  parabola: {
    intro: `L'esercizio di regressione dell'Homework #8 adattava una retta y = a + b x a un dataset (X, Y) con i minimi quadrati, e trovava che r² era sia la quota di varianza spiegata dalla retta sia il prodotto dei due coefficienti di regressione. Qui la retta diventa una parabola, y = a + b x + c x²: lo stesso funzionale con un coefficiente in più, e un coefficiente di determinazione R² che non è più il quadrato di una correlazione fra X e Y.`,
  },
  dataset: {
    intro: (q) => `Scegliete la fonte dei dati. All'apertura sono i byte inviati e ricevuti delle ${IT.int(DATA_SOURCE.records)} connessioni di NSL-KDD in logaritmo, il dataset predefinito dell'esercizio di regressione dell'Homework #8: lì la retta spiegava ${art('il', IT.pct(q.r2))} della varianza, qui la parabola ne spiega ${art('il', IT.pct(q.R2))}. Ogni scelta ricalcola la sezione 2.`,
    sourceLabel: 'Fonte',
    nLabel: (v) => `Punti: ${IT.int(v)}`,
    cLabel: (v) => `Curvatura c: ${IT.num(v, 1)}`,
    sigmaLabel: (v) => `Rumore σ: ${IT.num(v, 2)}`,
    shiftLabel: (v) => `x uniforme su [${IT.num(v - 1, 2)}; ${IT.num(v + 1, 2)}]`,
    newSample: 'Un altro campione',
    xLabel: 'X',
    yLabel: 'Y',
    classLabel: 'Connessioni',
    transformLabel: 'Scala',
    setLabel: 'Insieme',
    yoursNote: `I punti sono quelli del riquadro "Prova: la parabola da trascinare", qui sotto: modificateli lì.`,
    statsTitle: (label) => `Le statistiche di ${label}`,
    statsCols: { quantity: 'Quantità', x: 'X', y: 'Y' },
    statsRows: { n: 'Punti n', mean: 'Media', sd: 'Deviazione standard (n - 1)', min: 'Minimo', max: 'Massimo', distinct: 'Valori distinti' },
    together: (q) => (q.identifiable ? `Retta: r = ${IT.num(q.m.r, 4)}, r² = ${IT.num(q.r2, 4)}. Parabola: R² = ${IT.num(q.R2, 4)}. La parabola spiega ${IT.num(100 * q.gap, 2)} punti percentuali di varianza in più della retta.` : `Retta: r = ${IT.num(q.m.r, 4)}, r² = ${IT.num(q.r2, 4)}. x assume solo ${q.distinct} valori distinti: la parabola non è unica, e R² = r².`),
    chartTitle: (names) => `${names.y} contro ${names.x}: i punti, la retta e la parabola dei minimi quadrati`,
    weightsNote: 'I punti uguali sono disegnati una volta sola, con un cerchio tanto più grande quante più volte compaiono.',
    constant: (name) => `${name} ha un solo valore in questi dati: nessuna regressione esiste. Scegliete un'altra coppia o un'altra classe.`,
    citation: `Dati: ${DATA_SOURCE.dataset}, ${IT.int(DATA_SOURCE.records)} record. Licenza: "You may redistribute, republish, and mirror the ISCX NSL-KDD dataset in any form. However, any use or redistribution of the data must include a citation to the NSL-KDD dataset and the paper referenced below." Articolo: ${DATA_SOURCE.paper}.`,
    datasetLink: 'La pagina del dataset (UNB)',
    paperLink: `L'articolo (IEEE)`,
    galtonSource: `Dati: ${GALTON.source}. Le altezze delle donne, madri e figlie, sono moltiplicate per 1,08, come faceva Galton; le classi aperte agli estremi hanno i valori del data frame.`,
    anscombeSource: 'Dati: F. J. Anscombe, "Graphs in Statistical Analysis", The American Statistician 27(1), 1973, 17-21.',
    simulatedNote: (n, c, sigma, shift) => `Il campione simulato: ${IT.int(n)} punti con x uniforme su [${IT.num(shift - 1, 2)}; ${IT.num(shift + 1, 2)}] e y = 1 + x/2 + ${IT.num(c, 1)} x² + ${IT.num(sigma, 2)} Z, Z normale standard, seme ${DEFAULT_SEED}. Con x simmetrica attorno a 0 la retta non vede affatto c x²; spostata a destra, sui dati x² cresce quasi linearmente con x, e la retta cattura gran parte della curvatura.`,
  },
  tryParabola: {
    intro: (facts) => [
      `Un clic su un punto vuoto del grafico aggiunge un punto, un punto si trascina con il mouse o con un dito, un doppio clic lo toglie (ne restano sempre almeno ${LIMITS.points[0]}, al massimo ${EDITOR_MAX}). La retta e la parabola seguono mentre si trascina. All'apertura ci sono i punti dell'insieme II di Anscombe, che stanno su una parabola: R² = ${IT.num(facts.anscombe[1].R2, 6)} mentre r² = ${IT.num(facts.anscombe[1].r2, 4)}. Provate a rendere R² = r²: trascinate i punti finché stanno su una retta, oppure metteteli tutti su due rette verticali.`,
      'Da tastiera, con il grafico selezionato: le frecce spostano il punto scelto, Pagina su e Pagina giù ne scelgono un altro, + ne aggiunge uno al centro, Canc lo toglie.',
    ],
    canvasLabel: 'I vostri punti, da trascinare: frecce per spostare il punto scelto, Pagina su e Pagina giù per sceglierne un altro, + per aggiungerne uno, Canc per toglierlo',
    point: (i, x, y) => `Punto ${i + 1}: (${IT.plain(x)}; ${IT.plain(y)})`,
    textLabel: `Oppure scrivete o incollate i punti, uno per riga: x e y separati da una virgola, un punto e virgola, una tabulazione o uno spazio (con la virgola decimale usate il punto e virgola o lo spazio)`,
    headerLabel: 'La prima riga contiene i nomi delle colonne',
    reset: `Torna ad Anscombe II`,
    use: 'Usali come dataset della pagina',
    inUse: 'Sono il dataset della pagina',
    errors: {
      empty: 'Non ci sono punti.',
      line: (n, text) => `La riga ${n} ("${text}") non contiene due numeri.`,
      tooMany: `Al massimo ${IT.int(LIMITS.points[1])} punti.`,
      tooFew: `Servono almeno ${LIMITS.points[0]} punti.`,
      constant: 'Una delle due colonne ha un solo valore: nessuna regressione esiste.',
      editor: (n) => `Nel grafico si trascinano al massimo ${EDITOR_MAX} punti: questi (${IT.int(n)}) restano solo nel testo e nei calcoli.`,
    },
    summary: (q) => (q.identifiable ? `n = ${IT.int(q.n)}; retta y = ${IT.sig(q.line.coef[0])} ${IT.signed(q.line.coef[1])} x, r² = ${IT.num(q.r2, 6)}; parabola y = ${IT.sig(q.coef.a)} ${IT.signed(q.coef.b)} x ${IT.signed(q.coef.c)} x², R² = ${IT.num(q.R2, 6)}; R² - r² = ${IT.num(q.gap, 6)}${q.df > 0 ? `, test F di c = 0: p = ${IT.p(q.pF, q.log10pF)}` : ''}.` : `n = ${IT.int(q.n)}; retta r² = ${IT.num(q.r2, 4)}; x assume ${q.distinct} valori distinti, quindi la parabola non è unica e R² = r².`),
  },
  problem: {
    paras: [
      'Il problema dei minimi quadrati per la parabola: trovare a, b, c che rendono minima la somma dei quadrati delle distanze verticali dai punti,',
    ],
    formulas: 'F(a, b, c) = Σ (y_i - a - b x_i - c x_i²)²',
    derivatives: 'F è un polinomio di grado 2 in (a, b, c). Le sue derivate parziali si annullano nel minimo, il che dà tre equazioni lineari, le equazioni normali, scritte con le somme delle potenze di x:',
    formulasNormal: "∂F/∂a = 0:   a n      + b Σx    + c Σx²  = Σy\n∂F/∂b = 0:   a Σx     + b Σx²   + c Σx³  = Σxy\n∂F/∂c = 0:   a Σx²    + b Σx³   + c Σx⁴  = Σx²y\nin forma matriciale:  X'X β = X'y,   X = [1, x, x²],   β = (a, b, c)",
    hessian: `L'hessiana di F è 2 X'X. È definita positiva esattamente quando x assume almeno tre valori distinti: per ogni v = (v_0, v_1, v_2) ≠ 0, v'X'X v = Σ (v_0 + v_1 x_i + v_2 x_i²)², una somma di quadrati che si annulla solo se il polinomio v_0 + v_1 x + v_2 x² vale zero in ogni x_i, impossibile per un polinomio non nullo di grado al più 2 con tre radici distinte. Allora il minimo esiste, è unico ed è la soluzione delle equazioni normali. Con due valori distinti (Anscombe IV) X'X è singolare e infinite parabole si adattano altrettanto bene.`,
    square: `Il secondo modo, come l'Homework #8 completava i quadrati: poiché i residui e = y - Xβ* sono ortogonali alle colonne di X (è quello che dicono le equazioni normali), per ogni β`,
    formulasSquare: "F(β) = |y - Xβ* - X(β - β*)|² = |e|² + (β - β*)' X'X (β - β*) = F(β*) + (β - β*)' X'X (β - β*)",
    squareAfter: `e il secondo termine è positivo a meno che β = β*: β* è l'unico minimo e F(β*) = SSE è il suo valore. Gli insiemi di livello di F sono ellissoidi attorno a β*, come le ellissi dell'Homework #8 lo erano per (a, b).`,
    orthogonal: 'In una base migliore le tre equazioni si separano. Si sostituiscano 1, x, x² con i polinomi ortogonali dei dati, p_0 = 1, p_1 = x - x̄ e p_2 = x² meno la sua proiezione su p_0 e p_1, così che Σ p_j(x_i) p_k(x_i) = 0 per j ≠ k. Scrivendo la parabola come γ_0 p_0 + γ_1 p_1 + γ_2 p_2 il funzionale diventa una somma di quadrati separati, ciascun coefficiente minimizzato per conto suo: è il completamento dei quadrati dell\'Homework #8 per qualunque grado.',
    formulasOrthogonal: 'F = SSE + Σ_k |p_k|² (γ_k - α_k)²,   α_k = Σ y_i p_k(x_i) / Σ p_k(x_i)²\nα_0 = ȳ,   α_1 = Sxy / Sxx  (la pendenza della retta),   α_2 = ciò che la parabola aggiunge',
    tableTitle: (names) => `I due adattamenti di ${names.y} su ${names.x}: coefficienti, errori standard e test t`,
    cols: { model: 'Modello', term: 'Termine', estimate: 'Stima', se: 'Errore standard', t: 't', p: 'p' },
    models: { line: 'Retta', parabola: 'Parabola' },
    terms: { a: 'a (intercetta)', b: 'b (x)', c: 'c (x²)' },
    result: (q) => (q.identifiable ? `La parabola ${q.coef.c > 0 ? 'è rivolta verso l\'alto' : 'è rivolta verso il basso'}${q.vertex !== null ? `, con il vertice in x = ${IT.sig(q.vertex, 4)}` : ''}; c vale ${IT.sig(q.coef.c, 4)} ± ${IT.sig(q.parabola.se[2], 3)}, t = ${IT.num(q.tc, 2)}. I coefficienti ortogonali: α_1 = ${IT.sig(q.orthogonal.alpha[1], 5)} (la pendenza della retta, ${IT.sig(q.line.coef[1], 5)}) e α_2 = ${IT.sig(q.orthogonal.alpha[2], 5)}.` : `x assume ${q.distinct} valori distinti: X'X è singolare e la parabola non è unica.`),
  },
  two: {
    paras: [
      `L'Homework #8 disegnava due rette, Y su X e X su Y, e mostrava che r² = byx · bxy. Con le parabole i problemi sono di nuovo due: y = a + b x + c x², che minimizza le distanze verticali, e x = a' + b' y + c' y², che minimizza quelle orizzontali. Sono curve diverse e, a differenza delle rette, non sono nemmeno lo stesso tipo di curva nel piano: la prima è una parabola con l'asse verticale, la seconda con l'asse orizzontale.`,
    ],
    formulas: "y su x:  min Σ (y_i - a - b x_i - c x_i²)²    R²_(y|x) = corr(y, ŷ)²\nx su y:  min Σ (x_i - a' - b' y_i - c' y_i²)²    R²_(x|y) = corr(x, x̂)²\nrette:   r²_(y|x) = r²_(x|y) = r² = byx · bxy",
    after: `Che cosa cambia: per le rette il coefficiente di determinazione è lo stesso nelle due direzioni, r², perché r è simmetrico in X e Y. Per le parabole no: R²_(y|x) misura quanto bene una funzione di x prevede y, R²_(x|y) quanto bene una funzione di y prevede x, e una relazione può essere una buona funzione in una direzione e una cattiva nell'altra (una forma a U è una funzione di x ma non di y). L'identità della media geometrica non si trasferisce: il prodotto dei due coefficienti lineari non è nessuno dei due R².`,
    chartTitle: (names) => `Le due parabole: ${names.y} su ${names.x} e ${names.x} su ${names.y}, con le due rette`,
    tableTitle: 'Le due direzioni',
    cols: { direction: 'Direzione', line: 'r² della retta', parabola: 'R² della parabola', coef: 'Parabola' },
    rows: { yx: 'Y su X', xy: 'X su Y' },
    result: (two) => (two.yx.identifiable && two.xy.identifiable ? `Le due rette hanno lo stesso r² = ${IT.num(two.yx.r2, 4)}; le due parabole hanno R² = ${IT.num(two.yx.R2, 4)} (y su x) e ${IT.num(two.xy.R2, 4)} (x su y). Il prodotto dei coefficienti lineari delle due parabole è ${IT.num(two.yx.coef.b * two.xy.coef.b, 4)}: né r² né R².` : 'In una delle due direzioni la variabile assume meno di tre valori distinti: quella parabola non è unica.'),
  },
  determination: {
    paras: [
      `Le definizioni dell'Homework #8 si trasportano invariate. Con l'intercetta nel modello, SST = SSR + SSE: la variazione totale di y si divide nella parte che l'adattamento spiega e nella parte residua. Dimostrazione: y - ȳ = (ŷ - ȳ) + e, e Σ (ŷ_i - ȳ) e_i = 0, perché e è ortogonale a ogni colonna di X (le equazioni normali), quindi a ŷ, e alla colonna costante, quindi Σ e_i = 0. Allora R² = SSR/SST = 1 - SSE/SST, la quota della varianza spiegata dalla parabola.`,
      `La stessa ortogonalità dà una seconda lettura: Σ (y_i - ȳ)(ŷ_i - ȳ) = Σ (ŷ_i - ȳ)² = SSR, quindi il quadrato della correlazione fra y e i valori adattati è SSR²/(SST · SSR) = R². R² è il quadrato di una correlazione, ma fra y e ŷ, non fra y e x: la correlazione multipla di y con (x, x²). Geometricamente è il quadrato del coseno dell'angolo fra y centrato e la sua proiezione sul piano generato da x e x² centrati.`,
    ],
    formulas: 'SST = Σ (y_i - ȳ)²,   SSR = Σ (ŷ_i - ȳ)²,   SSE = Σ (y_i - ŷ_i)²\nSST = SSR + SSE   (richiede l\'intercetta)\nR² = SSR/SST = 1 - SSE/SST = corr(y, ŷ)²',
    differencesTitle: 'Che cosa cambia rispetto alla retta',
    differences: [
      'Non è il quadrato di corr(X, Y). Per la retta ŷ = a + b x è una funzione lineare di x, quindi corr(y, ŷ)² = corr(y, x)² = r². Per la parabola ŷ non è una funzione lineare di x, e R² = corr(y, ŷ)² differisce da r².',
      `Non è mai più piccolo. La retta è la parabola con c = 0, quindi la parabola minimizza F su un insieme più grande: SSE della parabola ≤ SSE della retta, R² ≥ r². Un modello con più coefficienti spiega sempre almeno altrettanto, anche quando il coefficiente in più è rumore: per questo la 2.6 ha bisogno del test F e di R² corretto.`,
      'Non è simmetrico in X e Y: la 2.3.',
      'Non cambia con i cambi di unità di nessuna delle due variabili (x → αx + β, y → γy + δ, α, γ ≠ 0), come r²: il piano generato da 1, x e x² non cambia.',
      'Misura l\'adattamento di una famiglia di curve, non la forza di una relazione. Y = X² su -3, ..., 3 ha r = 0 e R² = 1: una relazione perfetta che la retta non vede affatto.',
      'Senza intercetta la scomposizione non vale, e l\'R² che alcuni programmi stampano (Σ ŷ²/Σ y², non centrato) è un altro numero, non confrontabile con r².',
    ],
    chartTitle: (names) => `I residui della retta e della parabola contro ${names.x}`,
    chartNote: 'Se i residui della retta seguono una curva, la retta ha mancato una curvatura che la parabola toglie: i residui della parabola dovrebbero sembrare rumore attorno a 0.',
    tableTitle: 'La scomposizione della varianza, retta e parabola',
    cols: { part: 'Parte', line: 'Retta', parabola: 'Parabola' },
    rows: { sst: 'SST, totale', ssr: 'SSR, spiegata', sse: 'SSE, residua', R2: 'SSR/SST', oneMinus: '1 - SSE/SST', corr: 'corr(y, ŷ)²', adj: 'R² corretto' },
    result: (q, facts) => `${q.identifiable ? `Qui r² = ${IT.num(q.r2, 6)} e R² = ${IT.num(q.R2, 6)}; corr(y, ŷ)² = ${IT.num(q.fitCorr2, 6)} per la parabola.` : 'Qui la parabola non è unica, e R² = r².'} Su Y = X², x = -3, ..., 3: r² = ${IT.num(facts.square.r2, 4)}, R² = ${IT.num(facts.square.R2, 4)}.`,
  },
  equality: {
    theorem: 'Teorema. Quando x assume almeno tre valori distinti, R² della parabola è uguale a r² della retta esattamente quando il coefficiente c della parabola vale 0, cioè quando i residui della retta sono incorrelati con x². In generale',
    formulas: 'R² = r² + (1 - r²) ρ²,   ρ = corr(e, w) = la correlazione parziale di y e x² dato x\n  e = i residui di y su (1, x),   w = i residui di x² su (1, x)\nR² = r²   <=>   ρ = 0   <=>   ĉ = 0   <=>   Σ e_i x_i² = 0',
    proof: [
      `Dimostrazione. La parabola proietta y sul piano di 1, x e x², la retta su quello di 1 e x. Si scomponga il più grande nel più piccolo più la direzione w, la parte di x² ortogonale a 1 e x (il polinomio ortogonale p_2 della 2.2). La proiezione sul più grande è la proiezione sul più piccolo più la proiezione su w, quindi SSE_parabola = SSE_retta - (e · w)²/|w|², perché e è ciò che resta di y dopo la retta, e la sua parte lungo w è ciò che la parabola toglie in più.`,
      `Dividendo per SST: R² - r² = (e · w)²/(|w|² SST) = (1 - r²) (e · w)²/(|e|² |w|²) = (1 - r²) ρ², poiché |e|² = SSE_retta = (1 - r²) SST. Quindi R² - r² ≥ 0, con l'uguaglianza esattamente quando e · w = 0. E ĉ è il coefficiente di w nella proiezione, (e · w)/|w|², quindi ĉ = 0 è la stessa condizione. Poiché e è ortogonale a 1 e x, e · w = e · x² = Σ e_i x_i².`,
    ],
    casesTitle: 'Quando succede',
    cases: [
      'I punti stanno su una retta: e = 0, ρ = 0, R² = r² = 1.',
      'x assume solo due valori distinti (Anscombe IV): sui dati x² è una funzione lineare di x, w = 0, la parabola è la retta e non è nemmeno unica.',
      `I residui della retta risultano ortogonali a x²: una coincidenza del campione, o una costruzione (il pulsante del riquadro successivo toglie a y la sua parte lungo w, e R² = r² risulta esatto).`,
      `Mai per caso con dati veri: se la relazione vera è una retta più rumore, ĉ è una variabile aleatoria continua, e vale 0 con probabilità 0. R² supera r² di poco, in media (1 - r²)/(n - 2) sotto l'ipotesi nulla, e il test F della 2.6 dice se l'eccesso è più di questo.`,
      `Con x simmetrica attorno alla sua media, Σ (x_i - x̄)³ = 0: (x - x̄)² è già ortogonale a x - x̄, w è semplicemente (x - x̄)² meno la sua media, e la parabola scritta nelle potenze di x - x̄ ha esattamente la pendenza della retta. Allora R² = r² vuol dire Σ e_i (x_i - x̄)² = 0: i residui della retta non mostrano alcuna curvatura. È il caso in cui la retta è più cieca a una curvatura, perché una U simmetrica non aggiunge nulla alla pendenza.`,
      `Un'altra lettura: R² è il più grande quadrato di correlazione fra y e una qualunque combinazione b x + c x², raggiunto dalla parabola; r² è il valore per c = 0. Coincidono quando c = 0 è già il migliore.`,
    ],
    tableTitle: 'Il teorema su ogni dataset della pagina',
    cols: { dataset: 'Dataset', n: 'n', r2: 'r²', R2: 'R²', gap: 'R² - r²', partial: 'ρ', p: 'p del test F', exact: 'Esatto' },
    tableNote: (label) => `ρ: la correlazione parziale di y e x² dato x; p del test F: di c = 0 (2.6); esatto: le due identità corr(y, ŷ)² = R² e R² = r² + (1 - r²)ρ², verificate in aritmetica esatta. Il dataset scelto è ${label}.`,
    singular: "X'X singolare",
    result: (rows) => `Su ${rows.length} dataset l'identità R² = r² + (1 - r²)ρ² vale in aritmetica esatta su ${rows.filter((r) => r.decomposition).length} (gli altri: ${rows.filter((r) => r.decomposition === null).length} con X'X singolare, dove R² = r² per il secondo caso). Lo scarto R² - r² va da ${IT.sig(Math.min(...rows.map((r) => r.gap ?? 0)), 2)} a ${IT.num(Math.max(...rows.map((r) => r.gap ?? 0)), 3)}.`,
  },
  tryEquality: {
    intro: [
      `Una parabola simulata, y = 1 + x/2 + c x² + σ Z, per vedere il teorema al lavoro. Con le x simmetriche attorno a 0 e c = 0 la retta è il modello giusto e R² supera r² solo per il rumore. Allontanate c da 0: R² cresce, r² no, perché la retta non vede una curvatura simmetrica. Poi spostate le x a destra: su [${IT.plain(SHIFTS[SHIFTS.length - 1] - 1)}; ${IT.plain(SHIFTS[SHIFTS.length - 1] + 1)}] x² è quasi una funzione lineare di x, quindi la retta cattura gran parte della curvatura e r² torna vicino a R².`,
      `Il pulsante toglie a y la sua parte lungo w (il polinomio ortogonale p_2): ciò che resta ha ĉ = 0, e R² = r². Il confronto è fatto anche in aritmetica esatta: la differenza è piccola quanto l'arrotondamento dei dati lo consente, dell'ordine dell'ultima cifra.`,
    ],
    cLabel: (v) => `Curvatura c: ${IT.num(v, 1)}`,
    sigmaLabel: (v) => `Rumore σ: ${IT.num(v, 2)}`,
    shiftLabel: (v) => `x uniforme su [${IT.num(v - 1, 2)}; ${IT.num(v + 1, 2)}]`,
    nLabel: (v) => `Punti: ${IT.int(v)}`,
    flatOn: 'Restituisci la parte lungo p_2',
    flatOff: 'Togli la parte lungo p_2',
    scatterTitle: (flat) => (flat ? 'Il campione senza la sua parte lungo p_2: retta e parabola coincidono' : 'Il campione, con la retta e la parabola dei minimi quadrati'),
    curveTitle: 'R² e r² al variare della curvatura c da -2 a 2, le altre impostazioni come scelte',
    readout: (q, e) => (q.identifiable ? `r² = ${IT.num(q.r2, 6)}, R² = ${IT.num(q.R2, 6)}, R² - r² = ${IT.sig(q.gap, 3)}; correlazione parziale ρ = ${IT.num(q.partial, 4)}; ĉ = ${IT.sig(q.coef.c, 4)}, test F di c = 0: p = ${IT.p(q.pF, q.log10pF)}.${e && e.ok ? ` Aritmetica esatta: R² - r² = ${IT.sig(e.gapDouble, 3)}.` : ''}` : 'La parabola non è unica.'),
  },
  inference: {
    paras: [
      `La parabola è migliore della retta, o R² cresce solo perché c'è un coefficiente in più? I due modelli sono annidati (la retta è la parabola con c = 0), e la domanda è il test di H0: c = 0 in y = a + b x + c x² + ε con ε normale, indipendente, di varianza costante. La riduzione della somma dei quadrati dei residui, divisa per la varianza residua del modello più grande, ha la legge F di Fisher con 1 e n - 3 gradi di libertà; con un solo coefficiente è il quadrato della statistica t di ĉ.`,
      `R² corretto (Ezekiel, 1930) corregge R² per i gradi di libertà: divide SSE e SST per n - p - 1 e n - 1 invece che per n, così cresce solo quando il nuovo coefficiente riduce SSE più della sua quota. I gradi più alti continuano la stessa storia: R² non diminuisce mai con il grado, e con n valori distinti di x un polinomio di grado n - 1 passa per ogni punto, R² = 1 e nulla spiegato. Il test F di ogni grado contro il precedente, R² corretto e i criteri di Akaike e di Schwarz sono i freni.`,
    ],
    formulas: 'F = (SSE_retta - SSE_parabola) / (SSE_parabola / (n - 3))  ~  F(1, n - 3)  sotto H0: c = 0\nF = t²,  t = ĉ / SE(ĉ)\nR² corretto = 1 - (1 - R²) (n - 1)/(n - p - 1),   p = numero dei regressori (2 per la parabola)\nAIC = n ln(SSE/n) + 2(p + 1),   BIC = n ln(SSE/n) + (p + 1) ln n',
    degreesTitle: (names) => `R² e R² corretto dei polinomi di ${names.y} su ${names.x}, per grado`,
    fitTitle: (d) => `I polinomi dei minimi quadrati, dal grado 1 al grado ${d}`,
    fitNote: 'Il riproduttore scorre i gradi uno alla volta: il passo è il grado.',
    tableTitle: 'Ogni grado',
    cols: { degree: 'Grado', r2: 'R²', adj: 'R² corretto', s: 'Deviazione standard residua', F: 'F contro grado - 1', p: 'p', aic: 'AIC', bic: 'BIC' },
    result: (q, rows) => {
      const best = rows.reduce((a, r) => (Number.isFinite(r.adjR2) && r.adjR2 > a.adjR2 ? r : a), rows[0]);
      const bic = rows.reduce((a, r) => (r.bic < a.bic ? r : a), rows[0]);
      return `${q.identifiable && q.df > 0 ? `Per la parabola: F = ${IT.num(q.F, 3)} con 1 e ${IT.int(q.df)} gradi di libertà, p = ${IT.p(q.pF, q.log10pF)} (${q.pF < SIGNIFICANCE ? 'c = 0 rifiutata al 5%: la curvatura è reale' : 'c = 0 non rifiutata: la curvatura sta dentro il rumore'}); R² corretto ${IT.num(q.adjLine, 4)} per la retta e ${IT.num(q.adjParabola, 4)} per la parabola. ` : ''}Sui gradi da 1 a ${rows[rows.length - 1].degree}, R² va da ${IT.num(rows[0].r2, 4)} a ${IT.num(rows[rows.length - 1].r2, 4)}; R² corretto è massimo al grado ${best.degree}, BIC è minimo al grado ${bic.degree}.`;
    },
  },
  numerics: {
    paras: [
      `Sulla carta le equazioni normali sono la soluzione. Su un computer sono una trappola: X'X contiene somme fino a x⁴, e il suo numero di condizionamento, il rapporto fra il suo autovalore più grande e il più piccolo, è il quadrato di quello di X. L'errore relativo di una soluzione calcolata in virgola mobile può arrivare al numero di condizionamento per l'unità di arrotondamento dei double, circa 1,1 × 10^-16: si possono perdere circa log10 κ delle 16 cifre. Quando le x stanno lontane da 0 le colonne 1, x e x² sono quasi parallele, il numero di condizionamento esplode, e oltre 10^16 il limite non promette più alcuna cifra corretta.`,
      `I rimedi sono tre, e la pagina li usa tutti. Centrare e scalare x prima di costruire le colonne (u = (x - x̄)/s), il che toglie il quasi parallelismo. Non formare mai X'X: risolvere il problema dei minimi quadrati con la fattorizzazione QR di X, con le riflessioni di Householder (Golub, 1965), il cui errore dipende dal condizionamento di X, non del suo quadrato. Oppure usare i polinomi ortogonali della 2.2 (Forsythe, 1957), per i quali la matrice è diagonale. Poi controllare il risultato senza arrotondamenti: i dati sono numeri decimali, quindi frazioni di interi, e le equazioni normali si possono risolvere esattamente con interi di qualunque lunghezza.`,
    ],
    formulas: "κ(X'X) = κ(X)²,   errore relativo fino a circa κ · u,   u = 2^-53 ≈ 1,1 × 10^-16\nX = QR (Householder):  min |y - Xβ|² = min |Q'y - Rβ|²  =>  Rβ = (Q'y)_(1..3)\nesatto:  β = adj(M) v / det M,   M = X'X,  v = X'y  (interi, dopo la scala)",
    tableTitle: `Anscombe II con uno spostamento sommato a x: le cifre corrette di R² della parabola, con tre metodi`,
    cols: { offset: 'Spostamento', kappaRaw: "κ(X'X)", normal: 'Equazioni normali', rawQr: 'QR', centred: 'QR, x centrata' },
    tableNote: (exact, kappa) => `Le cifre corrette sono -log10 dell'errore relativo rispetto al valore esatto, R² = ${exact.replace('.', ',')}..., uguale per ogni spostamento; 16 vuol dire il double più vicino. Le prime due colonne usano x così com'è; con x centrata e scalata κ(X'X) vale ${IT.num(kappa, 2)} per ogni spostamento.`,
    singularValue: 'singolare',
    after: (rows, r2, maxUlps) => `Con x così com'è, le equazioni normali perdono la curvatura: con uno spostamento di ${IT.power(rows[2].offset)} R² è già ${IT.exact(rows[2].normal)} invece di ${IT.num(rows[2].exact, 12)}, con ${IT.power(rows[3].offset)} scende a ${IT.num(rows[3].normal, 6)}, l'r² della retta (${IT.num(r2, 6)}): la curvatura si è persa negli arrotondamenti. QR su x grezza resiste più a lungo, ma con ${IT.power(rows[4].offset)} la colonna x² si perde nell'arrotondamento di x e il problema sembra singolare. QR su x centrata e scalata ${maxUlps === 0 ? 'dà il double più vicino al valore esatto' : `resta entro ${IT.int(maxUlps)} unità dell'ultima cifra dal valore esatto`} per ogni spostamento: il condizionamento del problema centrato non dipende affatto dallo spostamento.`,
    exactTitle: 'Il dataset scelto, in aritmetica esatta',
    exact: (e, q, ulps) => (e.ok ? `R² = ${e.R2text.replace('.', ',')}... e r² = ${e.r2text.replace('.', ',')}... (frazioni di ${e.digits.num} cifre su ${e.digits.den}); corr(y, ŷ)² = R² esattamente: ${e.fitEqual ? 'sì' : 'no'}; R² = r² + (1 - r²)ρ² esattamente: ${e.decompositionEqual ? 'sì' : 'no'}; l'R² della pagina (QR in virgola mobile) è ${ulps === 0 ? 'il double più vicino al valore esatto' : `a ${IT.int(ulps)} unità dell'ultima cifra da esso`}.` : e.reason === 'singular' ? `X'X è singolare (det = 0): x assume meno di tre valori distinti. r² = ${e.r2text.replace('.', ',')}... esattamente, e R² = r².` : 'Una delle colonne è costante: nessuna regressione.'),
    note: `I valori esatti vengono dalle cifre decimali dei dati come il programma li contiene (8,04 è 804/100, non il numero binario più vicino), quindi sono le risposte esatte per quei dati. I logaritmi di NSL-KDD li calcola il browser, e Math.log10 può arrotondare l'ultima cifra binaria in modo diverso da un motore all'altro: su quei dati le ultime cifre esatte possono cambiare fra un browser e l'altro, mentre le verifiche, che confrontano ogni risultato con quello esatto sugli stessi dati, no.`,
  },
  checks: {
    intro: `Ogni numero della pagina è controllato contro un riferimento indipendente: il laboratorio contro una lettura in Python dei file conn.log originali; il generatore, le traiettorie, le ripetizioni, i flussi della 1.6, i campioni della 1.9 e la parabola simulata contro un porting indipendente in Python degli stessi algoritmi; le identità della 1.B contro le frazioni esatte di Python (Lagrange e Cauchy-Binet), i prodotti, le norme, le medie di potenza, il rivelatore e l'attacco contro NumPy, la legge di r contro la legge Beta di SciPy e Young contro mpmath; le leggi contro SciPy 1.17.1 e mpmath (la legge esatta di Kolmogorov anche contro la matrice di Durbin ricalcolata a 40 cifre, dove SciPy usa un'approssimazione sopra le 140 osservazioni); i test contro kstest di SciPy e le formule riscritte in NumPy; le parabole contro le equazioni normali risolte sulle frazioni esatte di Python e contro polyfit di NumPy; le equazioni normali della 2.7 contro le stesse operazioni in Python e i numeri di condizionamento contro numpy.linalg.cond.`,
    summary: (ok, total) => `${ok} verifiche superate su ${total}`,
    details: (n) => `Le ${n} verifiche, una per una`,
    cols: { check: 'Verifica', expected: 'Atteso', actual: 'Ottenuto', result: 'Esito' },
    groups: { data: 'I dati', process: 'Il processo e le sue simulazioni', laws: 'Le leggi', tests: 'I test', inequalities: 'Le disuguaglianze (1.B)', regression: 'La parabola', exact: 'Aritmetica esatta', numerics: 'I metodi di calcolo', generator: 'Il generatore' },
    ok: 'superata',
    failed: 'fallita',
  },
  tests: {
    intro: `Ogni test della pagina in una tabella, al livello 5%. L'ultima colonna dice che cosa aspettarsi: "accettare" quando l'ipotesi è vera per costruzione (un rifiuto è allora un errore di prima specie, che capita 1 volta su 20), "rifiutare" quando è falsa per costruzione, "dipende" per i dati veri o le scelte di chi legge.`,
    cols: { subject: 'Che cosa', hypothesis: 'Ipotesi nulla', statistic: 'Statistica', p: 'p-value', verdict: 'Al 5%', expected: 'Atteso' },
    verdicts: { reject: 'rifiutata', accept: 'non rifiutata' },
    expected: { accept: 'accettare', reject: 'rifiutare', depends: 'dipende' },
    rows: {
      gapsKs: { subject: 'Interarrivi della traiettoria (1.3)', hypothesis: 'X_i ~ Exp(λ)' },
      gapsLb: { subject: 'Interarrivi della traiettoria (1.3)', hypothesis: 'nessuna autocorrelazione fino al ritardo 10' },
      uniform: { subject: 'Arrivi della traiettoria dato N(T) (1.5)', hypothesis: 'T_i/T uniforme su (0, 1)' },
      order: (k) => ({ subject: `T_${k} nelle ripetizioni (1.4)`, hypothesis: `T_${k} ~ Gamma(${k}, λ)` }),
      bonferroni: (n) => ({ subject: `Tutti i ${n} ordini insieme (1.4)`, hypothesis: 'ogni T_k ~ Gamma(k, λ) (Bonferroni)' }),
      counts: { subject: 'N(T) nelle ripetizioni (1.5)', hypothesis: 'N(T) ~ Poisson(λT)' },
      dispersion: { subject: 'N(T) nelle ripetizioni (1.5)', hypothesis: 'varianza = media (indice di dispersione)' },
      merged: { subject: 'Somma di due flussi (1.6)', hypothesis: 'interarrivi ~ Exp(λ_1 + λ_2)' },
      share: { subject: 'Somma di due flussi (1.6)', hypothesis: 'ogni arrivo da un attacco con probabilità λ_2/(λ_1 + λ_2)' },
      first: { subject: 'Primi arrivi, ripetizioni (1.6)', hypothesis: 'P(il primo è un attacco) = λ_2/(λ_1 + λ_2)' },
      randomCorr: { subject: 'Diradamento casuale, ripetizioni (1.6)', hypothesis: 'conteggi tenuti e scartati incorrelati' },
      regularCorr: { subject: 'Uno ogni n, ripetizioni (1.6)', hypothesis: 'conteggi tenuti e scartati incorrelati' },
      randomThin: { subject: 'Diradamento casuale (1.6)', hypothesis: 'interarrivi tenuti ~ Exp(pλ)' },
      regularThin: { subject: 'Uno ogni n (1.6)', hypothesis: 'interarrivi tenuti ~ Exp(pλ)' },
      lab: (name) => ({ subject: `${name} (1.7)`, hypothesis: 'interarrivi esponenziali, intensità stimata (Lilliefors)' }),
      rLaw: (n) => ({ subject: `r di ${n} coppie indipendenti, ripetizioni (1.9)`, hypothesis: 'r segue la legge esatta (Fisher, 1915)' }),
      chosenF: (label) => ({ subject: `${label} (2.6)`, hypothesis: 'c = 0: la parabola non aggiunge nulla alla retta' }),
      F: (name) => ({ subject: `${name} (2.5)`, hypothesis: 'c = 0' }),
    },
    statistic: { D: 'D', Q: 'Q', X2: 'χ²', Dd: 'D', z: 'z', r: 'r', F: 'F', pmin: 'p min' },
    pending: 'Le righe del laboratorio arrivano quando sono simulati i p-value di Lilliefors.',
  },
  history: {
    intro: `La consegna incontra tre filoni di storia: la legge degli eventi rari, che è diventata il modello degli arrivi e del traffico delle reti; le disuguaglianze di Cauchy-Schwarz e di Hölder, nate per le somme e gli integrali e diventate la geometria degli spazi di funzioni; i minimi quadrati, che da una retta sono diventati qualunque polinomio.`,
    items: [
      { year: '1773', title: "Lagrange: un'identità sulle piramidi", text: `Studiando le piramidi triangolari Lagrange scrive l'identità (a² + b² + c²)(x² + y² + z²) - (ax + by + cz)² = (ay - bx)² + (bz - cy)² + (cx - az)²: la terza dimostrazione della 1.8, in tre dimensioni.` },
      { year: '1805-1809', title: 'Legendre e Gauss: i minimi quadrati', text: 'Legendre pubblica il metodo dei minimi quadrati nel 1805 per adattare le orbite delle comete; Gauss lo giustifica nel 1809 con la legge normale degli errori. Le equazioni normali sono loro.' },
      { year: '1812', title: 'Binet e Cauchy: il prodotto dei determinanti', text: `Il 30 novembre 1812 Binet e Cauchy presentano all'Institut de France, ciascuno per conto suo, il teorema sul determinante di un prodotto di matrici: la formula di Cauchy-Binet, che nella 1.9 scrive 1 - r² come una somma di aree di triangoli.` },
      { year: '1815', title: 'Gergonne: i polinomi e il loro disegno', text: `Gergonne studia i minimi quadrati con i polinomi e come scegliere i punti in cui misurare: il primo lavoro sul disegno degli esperimenti per la regressione polinomiale.` },
      { year: '1821', title: 'Cauchy: la disuguaglianza per le somme', text: `Nella Nota II del suo "Cours d'analyse" Cauchy dimostra |Σ a_i b_i| ≤ √(Σ a_i²) √(Σ b_i²) per le somme finite, con l'identità di Lagrange.` },
      { year: '1837', title: 'Poisson: la legge degli eventi rari', text: `Nelle sue "Recherches sur la probabilité des jugements" Poisson ottiene la legge che porta il suo nome come limite della binomiale con molte prove e probabilità piccola: il limite di "Prova: costruire il processo con lanci di moneta".` },
      { year: '1859', title: 'Bunyakovsky: gli integrali', text: `Bunyakovsky dimostra la forma per gli integrali, (∫ f g)² ≤ ∫ f² ∫ g², in una memoria dell'Accademia delle scienze di San Pietroburgo: in Russia e altrove la disuguaglianza porta anche il suo nome.` },
      { year: '1885-1888', title: 'Schwarz: il discriminante', text: `In un lavoro sulle superfici di area minima, scritto per i settant'anni di Weierstrass e stampato negli atti della Società delle scienze di Finlandia, Schwarz ritrova la forma per gli integrali doppi con la dimostrazione del discriminante, la prima della 1.8.` },
      { year: '1888-1889', title: 'Rogers e Hölder', text: `Rogers pubblica la disuguaglianza con gli esponenti coniugati nel 1888, nel Messenger of Mathematics; Hölder la ritrova un anno dopo nelle Göttinger Nachrichten, da una disuguaglianza per le funzioni convesse che anticipa quella di Jensen, e cita Rogers. Il nome rimasto è quello di Hölder.` },
      { year: '1896', title: 'Minkowski: la geometria dei numeri', text: `Nella "Geometrie der Zahlen" Minkowski studia i corpi convessi e le distanze che definiscono; la disuguaglianza triangolare di ‖·‖_p, che ne fa una norma, porta il suo nome.` },
      { year: '1898', title: 'Bortkiewicz: i calci dei cavalli', text: `Bortkiewicz adatta con la legge di Poisson i morti per calcio di cavallo nei corpi dell'esercito prussiano in vent'anni: la "legge dei piccoli numeri", i primi dati che la seguono.` },
      { year: '1900', title: 'Pearson: il test χ²', text: `Karl Pearson introduce il test χ² di adattamento, usato qui sui conteggi N(T).` },
      { year: '1901', title: 'Lyapunov: i momenti', text: `Nella sua dimostrazione del teorema del limite centrale Lyapunov usa la disuguaglianza fra i momenti, (E|X|^p)^(1/p) ≤ (E|X|^r)^(1/r) per p < r: le medie di potenza della 1.10.` },
      { year: '1903-1909', title: 'Lundberg ed Erlang: il processo nel tempo', text: `Lundberg modella i sinistri di un assicuratore come un processo di Poisson nel tempo (1903); Erlang, ingegnere della Compagnia telefonica di Copenaghen, le chiamate che arrivano a una centrale (1909). La legge Gamma dei tempi di arrivo con forma intera porta il suo nome.` },
      { year: '1908', title: 'Student: la legge di r indovinata', text: `In "The probable error of a correlation coefficient" Student studia r in piccoli campioni, anche estraendoli a mano da dati veri, e indovina la sua densità quando la correlazione vera è zero, proporzionale a (1 - r²)^((n - 4)/2): quella della 1.9.` },
      { year: '1910', title: 'Rutherford e Geiger: le particelle α', text: 'I conteggi delle particelle α emesse dal polonio in intervalli di 7,5 secondi seguono la legge di Poisson: la fisica trova il processo in natura.' },
      { year: '1910', title: 'Riesz: gli spazi L^p', text: `Riesz introduce gli spazi delle funzioni con |f|^p integrabile, scrive Hölder con 1/p + 1/q = 1 e mostra che i funzionali lineari continui su L^p si rappresentano con le funzioni di L^q: la dualità che nella 1.10 trova l'attacco peggiore.` },
      { year: '1912', title: 'W. H. Young: la disuguaglianza dei prodotti', text: `In una nota alla Royal Society sulle serie di Fourier William Henry Young dimostra a b ≤ ∫_0^a φ + ∫_0^b φ^(-1) per una funzione crescente φ: con φ(t) = t^(p-1) è la disuguaglianza di Young della 1.10, con le aree di "Prova: Young e le palle ℓ^p".` },
      { year: '1915', title: 'Fisher: la legge esatta di r', text: `Con un argomento geometrico nello spazio a n dimensioni Fisher ottiene la legge di r per ogni correlazione vera ρ; con ρ = 0 è quella indovinata da Student e messa alla prova nella 1.9.` },
      { year: '1921-1930', title: 'Wright ed Ezekiel: R² e la sua correzione', text: 'Sewall Wright chiama il quadrato della correlazione "coefficiente di determinazione" (1921); Ezekiel (1930) introduce la correzione per i gradi di libertà che porta il suo nome.' },
      { year: '1925-1934', title: 'Fisher e Snedecor: la legge F', text: `L'analisi della varianza di Fisher confronta le riduzioni della somma dei quadrati; Snedecor tabula la legge e la chiama F in onore di Fisher (1934). Il test di c = 0 è uno dei suoi casi più semplici.` },
      { year: '1933', title: 'Kolmogorov e Smirnov', text: `Kolmogorov trova la legge limite della massima distanza fra la funzione di ripartizione empirica e quella vera; Smirnov (1939) la estende. Durbin (1973) dà la legge esatta per ogni n, calcolata qui come l'hanno scritta Marsaglia, Tsang e Wang (2003).` },
      { year: '1943-1955', title: 'Palm e Khintchine: la sovrapposizione', text: 'Palm (1943) e Khintchine (1955) dimostrano che la sovrapposizione di molti flussi indipendenti e radi tende a un processo di Poisson: perché il traffico unito della 1.7 vi si avvicina.' },
      { year: '1957-1965', title: 'Forsythe e Golub: calcolarlo bene', text: 'Forsythe adatta polinomi con polinomi ortogonali generati da una ricorrenza (1957); Golub risolve i minimi quadrati con la QR di Householder (1965). Le equazioni normali smettono di essere il modo di calcolare.' },
      { year: '1967-1969', title: 'Lilliefors: i parametri stimati', text: 'Lilliefors mostra che il test KS con parametri stimati dai dati richiede una legge propria, e la tabula per simulazione, per la legge normale (1967) e per l\'esponenziale (1969): i p-value della 1.7.' },
      { year: '1995', title: 'Paxson e Floyd: il fallimento del modello di Poisson', text: '"Wide area traffic: the failure of Poisson modeling": gli arrivi delle sessioni degli utenti sono vicini a Poisson, le connessioni e i pacchetti al loro interno arrivano a raffiche su molte scale di tempo. Da allora un test degli interarrivi è un test della natura del traffico.' },
      { year: '2015', title: 'Goodfellow, Shlens e Szegedy: gli esempi avversari', text: `"Explaining and harnessing adversarial examples": la fragilità delle reti neurali ai piccoli cambiamenti dell'ingresso si spiega con il loro comportamento quasi lineare, e la mossa -ε sign(w), il "fast gradient sign method", è il caso p = ∞ della dualità di Hölder.` },
    ],
    after: `In sicurezza il processo di Poisson è l'ipotesi nulla di ogni rilevatore di intensità: un allarme sul numero di login falliti, una soglia sulle connessioni al secondo, un test della regolarità di uno scanner. La parabola è il primo passo oltre la retta nel modellare una relazione fra due misure del traffico: ciò che aggiunge si può provare, e il suo R² va letto per quello che è. E la dualità di Hölder misura gli attacchi: quanto un avversario con un budget ε in una norma può spostare il punteggio di un modello lineare è ε per la norma duale dei pesi, e per un modello lineare essere robusto vuol dire tenere piccola quella norma.`,
  },
  conclusion: {
    paras: (f) => [
      `Esercizio 1. Il processo di Poisson è stato simulato in tre modi che seguono le sue tre definizioni, e i loro conteggi e interarrivi non si distinguono (il χ² dei loro conteggi dà p = ${listOf(f.methods.map((m) => IT.p(m.fit.p, m.fit.log10p)), 'e')}). Nella traiettoria della pagina i ${IT.int(f.path.n)} interarrivi hanno media ${IT.num(f.path.mean, 4)} contro 1/λ = ${IT.num(1 / f.lambda, 4)} e coefficiente di variazione ${IT.num(f.path.cv, 3)}; il test KS contro Exp(λ) dà p = ${IT.p(f.path.ks.p, f.path.ks.log10p)}. I tempi di arrivo di ${IT.int(f.R)} ripetizioni seguono Gamma(k, λ) per ogni k (p di Bonferroni = ${IT.p(f.bonferroni)}), i conteggi seguono Poisson(λT) con indice di dispersione ${IT.num(f.dispersion, 3)}. Ogni legge teorica è stata dimostrata: gli interarrivi dall'indipendenza degli incrementi, i tempi di arrivo in tre modi, i conteggi per dualità, gli arrivi uniformi dalla densità congiunta.`,
      `La sovrapposizione e il diradamento mantengono il processo di Poisson, purché il diradamento sia casuale: un pacchetto ogni ${IT.int(f.every)} dà interarrivi con coefficiente di variazione ${IT.num(f.cvRegular, 3)} e conteggi correlati ${IT.num(f.corrRegular, 3)}. Gli arrivi veri del laboratorio non sono di Poisson, per ragioni che si leggono nei dati: gli host benigni per le pause e i timeout (coefficiente di variazione fino a ${IT.num(f.lab.cvMax, 2)}), lo scanner per le raffiche con -T4 (${IT.num(f.lab.t4.cv, 2)}) e per il suo orologio con -T1 (${IT.num(f.lab.t1.cv, 2)}). Uniti, i venti host si avvicinano a Poisson finché sono tutti attivi (${IT.num(f.lab.active.cv, 3)}), come prevedono Palm e Khintchine, e se ne allontanano quando finiscono uno dopo l'altro. Un test degli interarrivi distingue uno scanner furtivo da traffico casuale della stessa intensità.`,
      `Esercizio 1.B. La disuguaglianza di Cauchy-Schwarz è stata dimostrata in tre modi, con il caso di uguaglianza: il discriminante di ‖x - t y‖², la proiezione ortogonale e l'identità di Lagrange. Sui vettori centrati dice che r è il coseno di un angolo, quindi sta in [-1, 1] ed è ±1 solo per punti allineati; con l'identità di Cauchy-Binet, 1 - r² è la somma dei quadrati delle aree dei triangoli dei punti divisa per n S_xx S_yy, verificata in aritmetica esatta sui quattro insiemi di Anscombe. La legge esatta di r per coppie indipendenti, uniforme per n = 4, regge al test KS (${IT.int(f.rLaw.R)} ripetizioni, p = ${IT.p(f.rLaw.ks.p, f.rLaw.ks.log10p)}). La disuguaglianza di Hölder è stata dimostrata con quella di Young, con il vettore duale del caso di uguaglianza, Minkowski, Lyapunov e il confronto fra le norme. La dualità dà l'attacco peggiore a un rivelatore lineare${f.inequality ? `: con le quattordici colonne di NSL-KDD e ε = 0,5 deviazioni standard la mossa in norma ∞ fa passare ${art('il', IT.pct(f.inequality.full[0].half))} degli attacchi rilevati, quella in norma 2 ${art('il', IT.pct(f.inequality.full[1].half))}` : ''}.`,
      `Esercizio 2. Su ${f.label}, la retta spiega r² = ${IT.num(f.r2, 4)} della varianza, la parabola R² = ${IT.num(f.R2, 4)}${f.pF !== null ? `, e il test F di c = 0 dà p = ${IT.p(f.pF, f.log10pF)}` : ''}. R² della parabola è il quadrato di una correlazione, ma fra y e i valori adattati, non fra y e x: non è mai più piccolo di r², non è simmetrico in X e Y, ed è uguale a r² esattamente quando i residui della retta sono incorrelati con x², per l'identità R² = r² + (1 - r²)ρ², verificata in aritmetica esatta su ogni dataset della pagina. Calcolato con le equazioni normali perde le sue cifre appena x si allontana da 0; QR su x centrata le conserva tutte.`,
      `Tutte le ${f.checks} verifiche concordano con SciPy, mpmath, NumPy, le frazioni esatte di Python e un porting indipendente del generatore.`,
    ],
  },
  legends: {
    path: 'N(t), il conteggio',
    arrivals: 'arrivi',
    mean: 'λt, la media',
    gapsBars: 'interarrivi (densità)',
    expDensity: 'densità di Exp(λ)',
    ecdf: 'funzione di ripartizione empirica',
    ks: 'distanza KS D',
    quantiles: 'interarrivi contro quantili',
    diagonal: 'diagonale y = x',
    memoryShift: (f, lambda, F) => (f === 0 ? 's = 0' : `s = ${F.plain(f)}/λ = ${F.sig(f / lambda, 3)} s`),
    memoryTheory: 'e^(-λt)',
    orderBars: (k) => `T_${k} (densità)`,
    gammaDensity: (k) => `densità di Gamma(${k}, λ)`,
    normalApprox: 'legge normale, stessa media e varianza',
    countBars: 'conteggi (quota)',
    poissonPmf: 'probabilità di Poisson',
    windowBars: 'finestre (quota)',
    gridBars: 'conteggi della griglia (quota)',
    binomialPmf: 'probabilità binomiali',
    tv: 'variazione totale del conteggio',
    barbourHall: 'limite di Barbour-Hall',
    gapDistance: 'distanza KS degli interarrivi',
    benign: 'traffico benigno',
    attack: 'attacco',
    merged: 'somma',
    randomThin: 'diradamento casuale',
    regularThin: 'uno ogni n',
    labBars: 'interarrivi veri (densità)',
    labExp: 'esponenziale, stessa media',
    labRate: 'arrivi al secondo',
    labMeanRate: 'intensità media',
    points: 'punti',
    line: 'retta dei minimi quadrati',
    parabola: 'parabola dei minimi quadrati',
    centre: 'centro (x̄, ȳ)',
    parabolaYx: 'parabola y su x',
    parabolaXy: 'parabola x su y',
    lineYx: 'retta y su x',
    lineXy: 'retta x su y',
    residualsLine: 'residui della retta',
    residualsParabola: 'residui della parabola',
    zero: 'zero',
    R2: 'R² della parabola',
    r2: 'r² della retta',
    adjR2: 'R² corretto',
    polynomial: 'polinomio dei minimi quadrati',
    vectorX: 'vettore x',
    vectorY: 'vettore y',
    projection: 'proiezione t* y',
    residualZ: 'z = x - t* y, ortogonale a y',
    span: 'retta di y',
    parallelogram: 'parallelogramma di x e y',
    angle: 'angolo θ',
    qCurve: 'q(t) = ‖x - t y‖²',
    qMinimum: 'minimo ‖z‖² in t*',
    qStart: 'q(0) = ‖x‖²',
    rBars: (n) => `r di ${n} coppie (densità)`,
    rDensity: (n) => `densità esatta di r, n = ${n}`,
    rNormal: (n) => `normale N(0, 1/${n - 1})`,
    triangles: 'triangoli',
    largest: 'triangolo più grande',
    meanColumn: (c) => (['duration', 'src_bytes', 'dst_bytes'].includes(c) ? `log10(1 + ${c})` : c),
    holderPair: 'byte inviati e ricevuti (log)',
    holderPartner: 'x e il compagno |x|^(p0 - 1)',
    holderBound: 'limite 1 di Hölder',
    youngCurve: 'curva s = t^(p-1)',
    youngLeft: 'a^p/p, sotto la curva',
    youngRight: 'b^q/q, a sinistra della curva',
    youngRectangle: 'rettangolo a b',
    ballP: 'sfera unitaria di ℓ^p',
    ballQ: 'sfera unitaria di ℓ^q',
    dual: 'duale y* e retta y*·z = 1',
    normalRecords: 'connessioni normali',
    attackRecords: 'attacchi',
    boundary: 'soglia s(z) = 0',
    strip: 'allarmi cancellati da una mossa di misura ε',
    ball: 'palla di ℓ^p di raggio ε',
    move: 'mossa peggiore δ*',
    evasionPair: (p) => `p = ${p === Infinity ? '∞' : p}, 2 colonne`,
    evasionFull: (p) => `p = ${p === Infinity ? '∞' : p}, 14 colonne`,
  },
  tips: {
    arrival: (i, t, gap) => `Arrivo ${IT.int(i)} a t = ${IT.num(t, 3)} s, ${IT.num(gap, 3)} s dopo il precedente`,
    bar: (from, to, count, share) => `Da ${IT.sig(from, 3)} a ${IT.sig(to, 3)}: ${IT.int(count)} valori (${IT.pct(share)})`,
    count: (k, count, total, expected) => `N = ${IT.int(k)}: ${IT.int(count)} volte su ${IT.int(total)} (${IT.pct(total ? count / total : 0)}); atteso ${IT.pct(expected)}`,
    ecdf: (x, Fn, F) => `x = ${IT.sig(x, 4)}: empirica ${IT.num(Fn, 4)}, teorica ${IT.num(F, 4)}, differenza ${IT.num(Fn - F, 4)}`,
    qq: (i, q, x) => `Valore ${IT.int(i)}: quantile teorico ${IT.sig(q, 4)}, interarrivo ${IT.sig(x, 4)}`,
    memoryPart: (f, v) => `${f === 0 ? 's = 0' : `s = ${IT.plain(f)}/λ`}: ${IT.num(v, 3)}`,
    memory: (t, parts, theory) => `t = ${IT.sig(t, 3)} s: ${parts.join('; ')}${theory !== null ? `; e^(-λt) = ${IT.num(theory, 3)}` : ''}`,
    distances: (p, n, tv, bound, gap) => `p = ${IT.plain(p)} (${IT.int(n)} passi)${tv !== null ? `: variazione totale ${IT.sig(tv, 3)}` : ''}${bound !== null ? `, limite ${IT.sig(bound, 3)}` : ''}${gap !== null ? `, interarrivi ${IT.sig(gap, 3)}` : ''}`,
    merged: (i, t, attack) => `Arrivo ${IT.int(i)} della somma a t = ${IT.num(t, 3)} s: ${attack ? 'un attacco' : 'benigno'}`,
    thin: (random, kept, rest, w) => `${random ? 'Diradamento casuale' : 'Uno ogni n'}: ${IT.int(kept)} tenuti e ${IT.int(rest)} scartati${w > 1 ? ` (${IT.int(w)} ripetizioni)` : ''}`,
    labRate: (from, to, count, rate, mean) => `Da ${IT.sig(from, 4)} a ${IT.sig(to, 4)} s: ${IT.int(count)} arrivi, ${IT.sig(rate, 3)} al secondo contro una media di ${IT.sig(mean, 3)}`,
    centre: (x, y) => `Centro (${IT.sig(x, 5)}; ${IT.sig(y, 5)})`,
    point: (names, x, y, w, line, parabola) => `${names.x} = ${IT.sig(x, 5)}, ${names.y} = ${IT.sig(y, 5)}${w > 1 ? ` (${IT.int(w)} punti)` : ''}${line !== null ? `; retta ${IT.sig(line, 4)}` : ''}${parabola !== null ? `, parabola ${IT.sig(parabola, 4)}` : ''}`,
    residual: (line, xName, x, e, w) => `${line ? 'Retta' : 'Parabola'}: ${xName} = ${IT.sig(x, 5)}, residuo ${IT.sig(e, 4)}${w > 1 ? ` (${IT.int(w)} punti)` : ''}`,
    equalityAt: (c, R2, r2) => `c = ${IT.num(c, 1)}${R2 !== null ? `: R² = ${IT.num(R2, 4)}` : ''}${r2 !== null ? `, r² = ${IT.num(r2, 4)}` : ''}`,
    degree: (d, r2, adj) => `Grado ${d}${r2 !== null ? `: R² = ${IT.num(r2, 5)}` : ''}${adj !== null && Number.isFinite(adj) ? `, corretto ${IT.num(adj, 5)}` : ''}`,
    qStart: (xx) => `t = 0: q(0) = ‖x‖² = ${IT.sig(xx, 5)}`,
    qMinimum: (t, least) => `Minimo in t* = ${IT.sig(t, 5)}: q(t*) = ‖z‖² = ${IT.sig(least, 5)}`,
    qAt: (t, q) => `t = ${IT.sig(t, 4)}: q(t) = ${IT.sig(q, 4)}`,
    meanPart: (name, ratio) => `${name} ${IT.num(ratio, 3)}`,
    means: (p, parts) => `p = ${IT.short(p, 4)}, M_p / M_∞: ${parts.join('; ')}`,
    holderAt: (theta, p, data, partner, p0) => {
      const parts = [];
      if (data !== null) parts.push(`byte ${IT.num(data, 4)}`);
      if (partner !== null) parts.push(`compagno (p0 = ${IT.plain(p0)}) ${IT.num(partner, 4)}`);
      return `θ = ${IT.num(theta, 3)}, p = ${p === Infinity ? '∞' : IT.short(p, 4)}${parts.length ? `: ${parts.join('; ')}` : ''}`;
    },
    evasionPart: (p, full, share) => `p = ${p === Infinity ? '∞' : p}, ${full ? 14 : 2} colonne: ${IT.pct(share)}`,
    evasion: (eps, parts) => `ε = ${IT.num(eps, 2)}: ${parts.join('; ')}`,
    record: (isAttack, weight, z, score) => `${weight > 1 ? `${IT.int(weight)} ${isAttack ? 'attacchi' : 'connessioni normali'}` : isAttack ? 'Un attacco' : 'Una connessione normale'} in (${IT.num(z[0], 2)}; ${IT.num(z[1], 2)}): punteggio s = ${IT.num(score, 3)}, ${score > 0 ? 'allarme' : 'nessun allarme'}`,
  },
  download: {
    title: 'Scarica il codice',
    text: `Il programma completo in HTML, CSS e JavaScript, senza dipendenze, in italiano e in inglese, con gli arrivi del laboratorio e i dati di NSL-KDD, Anscombe e Galton dentro: dopo aver estratto l'archivio si apre con un doppio clic su index.html, anche offline. Con node homework9.js stampa nel terminale il processo (traiettoria, interarrivi, tempi di arrivo, conteggi, il laboratorio), le disuguaglianze della 1.B (Cauchy-Schwarz sui dati, i triangoli di Anscombe, la legge di r, Hölder, l'attacco peggiore), la parabola (R², r², il test F, la verifica esatta) e le verifiche; --lambda, --T, --R, --k, --seed, --data, --file (un CSV qualsiasi), --x, --y, --class, --log, --n, --c, --sigma e --shift cambiano i parametri.`,
    contents: 'Contenuto: index.html, style.css, homework9.js (dati, calcoli, grafici e riga di comando), app.js (interfaccia e testi), README.txt.',
    zip: 'Scarica homework9',
    online: 'Apri il programma online',
  },
  standalone: {
    subtitle: "Il processo di Poisson, simulato in tre modi, con le leggi dei suoi interarrivi e dei suoi tempi di arrivo dimostrate e provate, e arrivi veri da un laboratorio; le disuguaglianze di Cauchy-Schwarz e di Hölder, la normalizzazione di r e l'attacco peggiore a un rivelatore lineare; la regressione con una parabola, R² e quando è uguale a r².",
    course: 'Statistics, laurea magistrale in Cybersecurity, Sapienza Università di Roma',
    online: 'Versione online',
  },
};

// ---------------------------------------------------------------------------
// ENGLISH
// ---------------------------------------------------------------------------

const EN = formatters('.', ',', 'n/a', '×');
const verdictEn = (p) => (p < SIGNIFICANCE ? 'rejected' : 'not rejected');

const en = {
  fmt: EN,
  ui: {
    index: 'Contents',
    indexTitle: 'Homework contents',
    close: 'Close',
    backToTop: 'Back to top',
    computing: 'Computing...',
    language: 'Language',
    error: (message) => `The computation failed: ${message}`,
    yes: 'yes',
    no: 'no',
  },
  names: {
    sources: { simulated: 'Simulated parabola', yours: 'Your points', nslkdd: 'NSL-KDD', anscombe: 'Anscombe', galton: 'Galton' },
    classes: { normal: 'normal', dos: 'DoS', probe: 'Probe', r2l: 'R2L', u2r: 'U2R' },
    allClasses: 'all the connections',
    transforms: { none: 'values', log: 'log10(1 + v)' },
    parent: 'mid-parent (inches)',
    child: 'child (inches)',
    residual: 'residual',
    simulatedLabel: (n, c, sigma, shift) => `${EN.int(n)} points of y = 1 + x/2 + ${EN.num(c, 1)} x² + ${EN.num(sigma, 2)} Z, x uniform on [${EN.num(shift - 1, 2)}, ${EN.num(shift + 1, 2)}]`,
    yoursLabel: 'your points',
    anscombeLabel: (k) => `set ${k} of Anscombe`,
    galtonLabel: 'Galton\'s 928 parent-child pairs',
    nslLabel: (cls, log) => `NSL-KDD, ${cls}${log ? ', in logarithms' : ''}`,
    datasets: {
      chosen: 'The dataset chosen',
      anscombe1: 'Anscombe I',
      anscombe2: 'Anscombe II',
      anscombe3: 'Anscombe III',
      anscombe4: 'Anscombe IV',
      galton: 'Galton',
      nslBytes: 'NSL-KDD, log bytes sent and received',
      nslSame: 'NSL-KDD, same_srv_rate and diff_srv_rate',
      simulatedLine: 'Simulated, c = 0 (a line)',
      simulatedCurve: 'Simulated, c = 1, x symmetric',
    },
    methods: { gaps: 'Exponential gaps', uniforms: 'Count, then uniform times', grid: `Bernoulli grid, p = ${GRID_P}` },
    streams: { benign: 'The 20 benign hosts merged', 'benign-active': 'The 20 merged, while all are active', 'nmap-T4': 'nmap -T4: the scanner', 'nmap-T1': 'nmap -T1: the scanner', host: (h) => `Benign host ${h}` },
    streamsShort: { benign: 'merged', 'benign-active': 'merged, active', 'nmap-T4': 'nmap -T4', 'nmap-T1': 'nmap -T1' },
    time: 't (seconds)',
    count: 'N(t)',
    gap: 'gap (seconds)',
    expQuantile: 'quantile of Exp(λ)',
    expQuantileFitted: 'quantile of the fitted exponential',
    sample: 'gaps, sorted',
    ecdfY: 'distribution function',
    kept: 'arrivals kept',
    rest: 'arrivals left',
    index: 'gap number',
    tk: (k) => `T_${k} (seconds)`,
    share: 'T_i / T',
  },
  sections: {
    assignment: '0. The assignment',
    poisson: '1. Exercise 1: the Poisson process and the Cauchy-Schwarz inequality',
    definition: '1.1 The process and its three definitions',
    simulation: '1.2 Simulating it, in three ways',
    tryLive: 'Try it: the live process',
    interarrival: '1.3 The interarrival times: Exp(λ)',
    arrival: '1.4 The arrival times: Gamma(k, λ)',
    counts: '1.5 The counts, and the arrivals given their number',
    tryBuild: 'Try it: building the process from coin tosses',
    superposition: '1.6 Superposition and thinning',
    lab: '1.7 Real arrivals: the laboratory of the thesis',
    cauchy: '1.8 Exercise 1.B: Cauchy-Schwarz, three proofs',
    tryVectors: 'Try it: two vectors and the parabola',
    normalization: '1.9 The normalization of r',
    tryTriangles: 'Try it: 1 - r² as triangles',
    holder: "1.10 Hölder's inequality",
    tryYoung: 'Try it: Young and the ℓ^p balls',
    tryAttack: 'Try it: the worst attack on an IDS',
    parabola: '2. Exercise 2: the parabola',
    dataset: '2.1 The dataset (X, Y)',
    tryParabola: 'Try it: the parabola to drag',
    problem: '2.2 The problem: the functional F(a, b, c)',
    two: '2.3 The two regression parabolas',
    determination: '2.4 R² for the parabola: what changes',
    equality: '2.5 When is R² equal to r²?',
    tryEquality: 'Try it: when R² = r²',
    inference: '2.6 The F test, adjusted R² and higher degrees',
    numerics: '2.7 Computing it: conditioning and exact arithmetic',
    checks: '3. Checks',
    tests: '4. Summary of the statistical tests',
    history: '5. Historical context',
    conclusion: '6. Conclusions',
  },
  assignment: {
    intro: [
      "The assignment has two exercises and a part 1.B between them. The first asks to simulate a Poisson process with rate λ, to find the empirical distributions of the arrival times and of the interarrival times, to compare them with the theoretical ones, and to prove the theoretical results. Part 1.B asks to prove the Cauchy-Schwarz inequality |x·y| ≤ ‖x‖ ‖y‖, useful for the normalization of r, and optionally its generalization, Hölder's inequality. The second asks to redo the regression exercise of Homework #8 with a parabola instead of a straight line, and to discuss the coefficient of determination R²: what changes from the linear case, and whether and when it coincides with the square of Pearson's correlation coefficient.",
      "Section 1 follows the first exercise. It defines the process in three equivalent ways (1.1) and simulates it in three ways that follow the three definitions (1.2). The interarrival times are compared with Exp(λ) and the result is proved (1.3), and the arrival times are compared with Gamma(k, λ) and proved three times (1.4). The counts N(T) and the arrivals given their number complete the picture (1.5). Two results that matter in security come next, superposition and thinning (1.6), and then a question the simulation cannot answer: are real arrivals Poisson? The connections of the laboratory of my thesis say no, and say why (1.7). Part 1.B closes the section: three proofs of Cauchy-Schwarz, with the case of equality (1.8); what follows for r, the cosine of an angle, with 1 - r² written as a sum of areas of triangles and the exact law of r for independent data (1.9); Hölder's inequality, proved through Young's, with Minkowski, Lyapunov and the duality of the norms, which says which is the worst attack on a linear detector (1.10).",
      'Section 2 follows the second exercise on the same datasets as Homework #8. It poses and solves the least squares problem for the parabola (2.2), draws the two parabolas, y on x and x on y, as Homework #8 drew the two lines (2.3), and defines R² for the parabola and lists what changes (2.4). The question of the assignment is answered with a theorem and its proof (2.5): R² = r² exactly when the residuals of the line are uncorrelated with x², with the cases where it happens. The F test, adjusted R² and higher degrees follow (2.6), and then how to compute all this without losing digits, checked in exact arithmetic (2.7). The page ends with the checks, the summary of the tests, the historical context and the conclusions.',
      'All the numbers are computed in the browser from the generator with seed 2026, and the downloadable program prints the same ones. The charts zoom (Ctrl + wheel, or a dragged rectangle; double click for the whole view), and the entries of the legends are buttons that hide the parts of the drawing.',
    ],
    originalTitle: 'The original text of the assignment',
    originalNote: 'As the professor wrote it, in English.',
  },
  poisson: {
    intro: 'Events that happen one at a time, at random instants, with no memory of the past and at a constant average rate: the connection attempts reaching a server, the failed logins on an account, the alarms of an intrusion detection system on a quiet day. The Poisson process is the model of these arrivals, and the reference against which an anomaly is measured.',
  },
  definition: {
    paras: [
      'A counting process N(t), t ≥ 0, counts the arrivals in (0, t]: it starts from N(0) = 0, takes whole values and never decreases. The arrival times are T_1 < T_2 < ..., the instants of the jumps, and the interarrival times (the gaps) are X_1 = T_1, X_i = T_i - T_(i-1). The Poisson process of rate λ > 0 has three classical definitions, and they are equivalent:',
    ],
    formulas: 'A. Independent and stationary increments, and N(t) ~ Poisson(λt):\n     P(N(s + t) - N(s) = n) = e^(-λt) (λt)^n / n!,   n = 0, 1, 2, ...\nB. Independent and stationary increments, and in a short interval h:\n     P(N(h) = 1) = λh + o(h),   P(N(h) ≥ 2) = o(h)\nC. The gaps X_1, X_2, ... are independent, each Exp(λ):\n     P(X_i > t) = e^(-λt),   T_n = X_1 + ... + X_n,   N(t) = max { n : T_n ≤ t }',
    after: [
      'From A to B: P(N(h) = 1) = λh e^(-λh) = λh + o(h) and P(N(h) ≥ 2) = 1 - e^(-λh)(1 + λh) = o(h). From B to A: with P_n(t) = P(N(t) = n), independent increments give P_n(t + h) = P_n(t)(1 - λh) + P_(n-1)(t) λh + o(h), so P_n\'(t) = -λ P_n(t) + λ P_(n-1)(t), with P_0(0) = 1 and P_n(0) = 0 for n ≥ 1; the solution, by induction on n, is P_n(t) = e^(-λt)(λt)^n/n!. From A to C is the theorem of 1.3, from C to A the duality of 1.4: the three definitions describe the same process.',
      'Definition B is the one a security analyst recognises: in a short interval at most one event, with probability proportional to its length, independently of the past. Definition C is the one a computer can simulate. Definition A is the one a test can check, by counting.',
    ],
  },
  simulation: {
    intro: 'Choose the rate λ, the horizon T and the number R of repetitions. Every choice recomputes sections 1.2 to 1.5; "Another path" draws a new path with the same settings.',
    lambdaLabel: (v) => `Rate λ: ${EN.plain(v)} arrivals per second`,
    horizonLabel: (v) => `Horizon T: ${EN.int(v)} seconds`,
    repetitionsLabel: (v) => `Repetitions R: ${EN.int(v)}`,
    methodLabel: 'The path drawn by',
    newPath: 'Another path',
    algorithms: [
      'First way, from definition C: draw the gaps. If U is uniform on (0, 1), X = -ln(U)/λ is Exp(λ), because P(X > t) = P(U < e^(-λt)) = e^(-λt): the inverse of the distribution function turns a uniform into any continuous law. The arrivals are the running sums of the gaps, until they pass T.',
      'Second way, from 1.5: draw first how many arrivals there are, N(T) ~ Poisson(λT), by inversion (the smallest n whose distribution function reaches U, searched from the mode), then place them uniformly on (0, T] and sort them. It needs the theorem of 1.5: given N(T) = n, the arrival times are distributed as n sorted uniform times.',
      'Third way, from definition B: cut the time into steps of length dt = p/λ, and in every step toss a coin that gives an arrival with probability p. With p small the process is close to the Poisson one; "Try it: building the process" measures how close. The steps without an arrival need not be tossed one by one: their number before the next arrival is geometric, and one uniform gives it.',
    ],
    formulas: 'gaps:      X = -ln(U)/λ,   T_i = T_(i-1) + X_i\ncount:     N = min { n : P(Poisson(λT) ≤ n) ≥ U },   then T_(i) = T · U_(i), sorted\ngrid:      steps of dt = p/λ;  G = ceil(ln U / ln(1 - p)) steps to the next arrival',
    pathTitle: (lambda, T, method) => `A path of the process: λ = ${EN.plain(lambda)}, T = ${EN.int(T)} s, by ${method.toLowerCase()}`,
    pathNote: 'The player goes through the arrivals one at a time: each step of the staircase is an arrival, each run of the staircase a gap.',
    readout: (f, lambda, T) => `${EN.int(f.arrivals.length)} arrivals in ${EN.int(T)} seconds, against λT = ${EN.num(lambda * T, 0)} expected (standard deviation √(λT) = ${EN.num(Math.sqrt(lambda * T), 1)}); mean gap ${EN.num(f.analysis.mean, 4)} s against 1/λ = ${EN.num(1 / lambda, 4)} s.`,
    methodsTitle: (R) => `The three ways compared, ${EN.int(R)} repetitions each`,
    cols: { method: 'Way', mean: 'Mean N(T)', variance: 'Variance', ratio: 'Var/mean', fit: 'χ² p', dispersion: 'Dispersion p', ks: 'KS p' },
    short: { gaps: 'Gaps', uniforms: 'Count', grid: 'Grid' },
    tableNote: 'The columns: mean and variance of the R counts N(T); p of the χ² test of the counts against Poisson(λT) and of their index of dispersion; p of the KS test of the gaps of one path against Exp(λ). "Count" is the second way (first N(T), then uniform times), "Grid" the third.',
    methodsResult: (rows, lambda, T) => `The three ways give counts with mean and variance both close to λT = ${EN.num(lambda * T, 0)} (variance/mean ${listOf(rows.map((r) => EN.num(r.ratio, 3)), 'and')}), counts that the χ² test does not tell from Poisson(λT) (p = ${listOf(rows.map((r) => EN.p(r.fit.p, r.fit.log10p)), 'and')}) and gaps that the KS test does not tell from Exp(λ). The grid is an approximation, but with p = ${GRID_P} it is already invisible at these sample sizes: the next box shows where it becomes visible.`,
    running: (done, total) => `Repetitions: ${EN.int(done)} of ${EN.int(total)}...`,
    tooFew: (n) => `This path has only ${EN.int(n)} arrivals: too few for the comparisons of 1.3. Draw another path or choose a larger λ or T.`,
  },
  tryLive: {
    intro: [
      'A Poisson process that runs while you watch: the clock advances (one simulated second per second, or faster) and every arrival is drawn as it happens. Below, the gaps collected so far against the density of Exp(λ), and the counts of the windows of one second already closed against Poisson(λ). At first the histograms are rough; after a minute or two they settle on the curves, which is the law of large numbers at work on the empirical distributions.',
    ],
    lambdaLabel: (v) => `Rate λ: ${EN.plain(v)} per second`,
    speedLabel: 'Speed of the clock',
    play: 'Start',
    pause: 'Pause',
    restart: 'Start again',
    pathTitle: (lambda) => `The process as it runs, λ = ${EN.plain(lambda)} per second`,
    gapsTitle: (lambda) => `The gaps so far against the density of Exp(${EN.plain(lambda)})`,
    countsTitle: (lambda) => `Arrivals per window of ${EN.int(LIVE_WINDOW)} s against Poisson(${EN.plain(lambda * LIVE_WINDOW)})`,
    stopped: (n) => `The process stopped after ${EN.int(n)} arrivals: "Start again" runs it again from zero.`,
    readout: (live, charts) => `Clock: ${EN.num(live.clock, 1)} s; ${EN.int(live.arrivals.length)} arrivals (λt = ${EN.num(live.lambda * live.clock, 1)}); ${charts.windows.length === 1 ? '1 window closed' : `${EN.int(charts.windows.length)} windows closed`}${charts.ks ? `; KS distance of the gaps from Exp(λ) ${EN.num(charts.ks.D, 3)}, p = ${EN.p(charts.ks.p, charts.ks.log10p)}` : ''}.`,
  },
  interarrival: {
    theorem: 'Theorem. In a Poisson process of rate λ (definition A) the gaps X_1, X_2, ... are independent and each has the exponential law of rate λ: P(X_i > t) = e^(-λt), density λ e^(-λt), mean 1/λ, variance 1/λ².',
    proof: [
      'Proof. The first gap is longer than t exactly when (0, t] has no arrival: P(X_1 > t) = P(N(t) = 0) = e^(-λt). For the second, condition on the first arrival: given X_1 = s, X_2 > t means no arrival in (s, s + t]. That increment is independent of what happened in (0, s] (independent increments) and has the law of N(t) (stationary increments), so P(X_2 > t | X_1 = s) = P(N(t) = 0) = e^(-λt), whatever s is. Hence X_2 is independent of X_1 and Exp(λ). The same argument, conditioning on T_(n-1) = s, gives every X_n. (The conditioning on a continuous X_1 = s is made rigorous by the strong Markov property of the process at the stopping times T_n.)',
      'The exponential law is the only continuous law without memory: P(X > s + t | X > s) = P(X > t) for all s, t ≥ 0. Indeed with g(t) = P(X > t) the condition is g(s + t) = g(s) g(t); g is monotone, so the only solutions are g(t) = e^(-λt) (Cauchy\'s functional equation). A process whose gaps had memory would not have independent increments: the lack of memory of the gaps is the independence of the increments, seen from the arrivals.',
    ],
    formulas: 'P(X_1 > t) = P(N(t) = 0) = e^(-λt)\nP(X_n > t | T_(n-1) = s) = P(N(s + t) - N(s) = 0) = e^(-λt)\nE[X] = 1/λ,   Var[X] = 1/λ²,   median = ln 2/λ,   P(X > s + t | X > s) = e^(-λt)',
    histTitle: (lambda) => `The gaps of the path against the density of Exp(${EN.plain(lambda)})`,
    ecdfTitle: (lambda) => `Empirical distribution function of the gaps against that of Exp(${EN.plain(lambda)}), with the KS distance`,
    qqTitle: (lambda) => `Quantile plot: the gaps, sorted, against the quantiles of Exp(${EN.plain(lambda)})`,
    memoryTitle: (lambda) => `The lack of memory: among the gaps longer than s, the share longer than s + t, against e^(-${EN.plain(lambda)} t)`,
    memoryText: 'If the gaps have no memory, the share of those longer than s + t among those longer than s does not depend on s: the curves for s = 0, half the mean gap, one and two mean gaps should lie on the same exponential. The larger s, the fewer gaps are left, and the noisier the curve.',
    tableTitle: 'The gaps of the path against Exp(λ)',
    cols: { quantity: 'Quantity', sample: 'In the path', theory: 'Exp(λ)' },
    rows: { n: 'Gaps', mean: 'Mean', sd: 'Standard deviation', cv: 'Coefficient of variation', median: 'Median', beyond: 'Share longer than the mean 1/λ' },
    tests: 'The two tests. Kolmogorov-Smirnov compares the empirical distribution function with that of Exp(λ): its statistic D is the largest vertical distance between the two, and its law under the hypothesis is known exactly for every n (Kolmogorov, 1933; the exact computation follows Durbin, 1973, as Marsaglia, Tsang and Wang wrote it in 2003). Ljung-Box checks the independence: it adds up the squared autocorrelations of the gaps up to lag 10, which under independence is about χ² with 10 degrees of freedom.',
    result: (f, lambda) => `In the path: mean gap ${EN.num(f.analysis.mean, 4)} s against 1/λ = ${EN.num(1 / lambda, 4)}; coefficient of variation ${EN.num(f.analysis.cv, 3)} against 1; KS distance D = ${EN.num(f.analysis.ks.D, 4)} with n = ${EN.int(f.analysis.n)}, p = ${EN.p(f.analysis.ks.p, f.analysis.ks.log10p)} (${verdictEn(f.analysis.ks.p)} at 5%); Ljung-Box Q = ${EN.num(f.analysis.lb.Q, 2)}, p = ${EN.p(f.analysis.lb.p, f.analysis.lb.log10p)} (${verdictEn(f.analysis.lb.p)}).`,
  },
  arrival: {
    theorem: 'Theorem. The k-th arrival time T_k = X_1 + ... + X_k has the Gamma law of shape k and rate λ (the Erlang law): density f(t) = λ^k t^(k-1) e^(-λt)/(k - 1)!, mean k/λ, variance k/λ².',
    proofs: [
      'First proof, by duality with the counts. The k-th arrival comes by t exactly when there are at least k arrivals in (0, t]: {T_k ≤ t} = {N(t) ≥ k}. So P(T_k ≤ t) = 1 - Σ_(j<k) e^(-λt)(λt)^j/j!. Differentiating, the sum telescopes: d/dt [e^(-λt)(λt)^j/j!] = λ e^(-λt)(λt)^(j-1)/(j-1)! - λ e^(-λt)(λt)^j/j!, and only the last term survives, f(t) = λ e^(-λt)(λt)^(k-1)/(k-1)!.',
      'Second proof, by convolution and induction. T_1 = X_1 is Exp(λ), Gamma(1, λ). If T_k is Gamma(k, λ), T_(k+1) = T_k + X_(k+1) with X_(k+1) independent, so its density is ∫_0^t λ^k s^(k-1) e^(-λs)/(k-1)! · λ e^(-λ(t-s)) ds = λ^(k+1) e^(-λt) t^k/k!.',
      'Third proof, by moment generating functions. E[e^(uX)] = λ/(λ - u) for u < λ; a sum of independent variables has the product, so E[e^(u T_k)] = (λ/(λ - u))^k, the generating function of Gamma(k, λ), which determines the law. Mean and variance add up: k/λ and k/λ². By the central limit theorem, for large k T_k is close to the normal law with the same mean and variance: the dashed curve of the chart.',
      'The joint law of the first n arrivals follows from the gaps by the change of variables t_i = x_1 + ... + x_i, whose Jacobian is 1: f(t_1, ..., t_n) = λ^n e^(-λ t_n) on 0 < t_1 < ... < t_n. It depends only on the last time: section 1.5 uses it.',
    ],
    formulas: '{T_k ≤ t} = {N(t) ≥ k}   =>   P(T_k ≤ t) = 1 - Σ_(j=0)^(k-1) e^(-λt) (λt)^j / j!\nf_(T_k)(t) = λ^k t^(k-1) e^(-λt) / (k - 1)!,   E[T_k] = k/λ,   Var[T_k] = k/λ²\nE[e^(u T_k)] = (λ / (λ - u))^k',
    orderLabel: 'Order k of the arrival',
    intro: (R) => `The empirical distribution of T_k needs many paths: the page repeats the process R = ${EN.int(R)} times (each one followed until it has passed T and has at least ${ORDERS[ORDERS.length - 1]} arrivals) and keeps the arrival times for k = ${listOf(ORDERS.map(String), 'and')}.`,
    histTitle: (k, lambda, R) => `T_${k} in ${EN.int(R)} repetitions against Gamma(${k}, ${EN.plain(lambda)}), and the normal law with the same mean and variance`,
    ecdfTitle: (k, lambda) => `Empirical distribution function of T_${k} against that of Gamma(${k}, ${EN.plain(lambda)})`,
    tableTitle: (R) => `Every order k: the moments of T_k in ${EN.int(R)} repetitions and the KS test against Gamma(k, λ)`,
    cols: { k: 'k', mean: 'Mean', theoryMean: 'k/λ', variance: 'Variance', theoryVariance: 'k/λ²', D: 'KS D', p: 'p' },
    result: (o, lambda) => `T_${o.k}: mean ${EN.num(o.mean, 4)} against k/λ = ${EN.num(o.theoryMean, 4)}, variance ${EN.num(o.variance, 4)} against k/λ² = ${EN.num(o.theoryVariance, 4)}; KS distance from Gamma(${o.k}, ${EN.plain(lambda)}) D = ${EN.num(o.ks.D, 4)}, p = ${EN.p(o.ks.p, o.ks.log10p)} (${verdictEn(o.ks.p)} at 5%).`,
    multiple: (orders) => {
      const rejected = orders.filter((o) => o.ks.p < SIGNIFICANCE);
      const smallest = Math.min(...orders.map((o) => o.ks.p));
      const bonferroni = Math.min(1, smallest * orders.length);
      const head = rejected.length
        ? `At 5% ${rejected.length === 1 ? `one of the ${orders.length} tests rejects (k = ${rejected[0].k})` : `${rejected.length} of the ${orders.length} tests reject (k = ${listOf(rejected.map((o) => String(o.k)), 'and')})`}, although every hypothesis is true by construction.`
        : `At 5% none of the ${orders.length} tests rejects.`;
      return `${head} With ${orders.length} tests at 5% about ${EN.num(0.05 * orders.length, 2)} false rejections are expected on average, and the chance of at least one is close to 1 - 0.95^${orders.length} = ${EN.pct(1 - 0.95 ** orders.length, 0)} (a little less here, because the tests share the same repetitions). The question for the whole family is answered by Bonferroni's correction: the smallest p-value times the number of tests, ${EN.p(smallest)} × ${orders.length} = ${EN.p(bonferroni)}, ${bonferroni < SIGNIFICANCE ? 'which still rejects' : 'which does not reject'}.`;
    },
  },
  counts: {
    theorem: 'Theorem. N(t) ~ Poisson(λt): mean and variance are both λt, and the variance/mean ratio, the index of dispersion, is 1.',
    proof: 'Proof from definition C, by the duality of 1.4: P(N(t) = n) = P(T_n ≤ t) - P(T_(n+1) ≤ t) = [1 - Σ_(j<n) ...] - [1 - Σ_(j≤n) ...] = e^(-λt)(λt)^n/n!. So definition C gives definition A, and the three definitions close the circle.',
    uniformTheorem: 'Theorem. Given N(T) = n, the arrival times T_1 < ... < T_n are distributed as the order statistics of n independent uniform times on (0, T).',
    uniformProof: 'Proof. From the joint density of 1.4, the event {T_1 ∈ dt_1, ..., T_n ∈ dt_n, N(T) = n} has density λ^n e^(-λ t_n) · e^(-λ(T - t_n)) = λ^n e^(-λT) on 0 < t_1 < ... < t_n < T (the last factor: no arrival in (t_n, T]). Divided by P(N(T) = n) = e^(-λT)(λT)^n/n!, it gives n!/T^n on the ordered set: the density of n sorted uniforms. It is constant, so the process puts no arrival in a privileged place, and the second way of simulating of 1.2 is exact.',
    formulas: 'P(N(t) = n) = P(T_n ≤ t) - P(T_(n+1) ≤ t) = e^(-λt) (λt)^n / n!\nf(t_1, ..., t_n | N(T) = n) = n! / T^n   on 0 < t_1 < ... < t_n < T',
    tests: 'The counts are tested in two ways. Pearson\'s χ² compares the frequencies of the values of N(T) with the Poisson probabilities, grouping the tails until every class expects at least 5. Fisher\'s index of dispersion, Σ (N_j - N̄)²/N̄, is about χ² with R - 1 degrees of freedom when the counts are Poisson, and is read on both sides: counts too regular are as suspicious as counts in bursts.',
    countsTitle: (lambda, T, R) => `N(${EN.int(T)}) in ${EN.int(R)} repetitions against Poisson(${EN.num(lambda * T, 0)})`,
    uniformTitle: (n, T) => `The ${EN.int(n)} arrivals of the path divided by T = ${EN.int(T)}, against the uniform law`,
    result: (r, lambda, T) => `N(T) in the repetitions: mean ${EN.num(r.dispersion.mean, 3)} and variance ${EN.num(r.dispersion.variance, 3)} against λT = ${EN.num(lambda * T, 0)}; index of dispersion ${EN.num(r.dispersion.ratio, 4)}, p = ${EN.p(r.dispersion.p, r.dispersion.log10p)}; χ² = ${EN.num(r.fit.X2, 2)} on ${r.fit.df} degrees of freedom, p = ${EN.p(r.fit.p, r.fit.log10p)} (${verdictEn(r.fit.p)} at 5%).`,
    uniformResult: (u) => `The arrivals of the path, divided by T, against the uniform law: KS distance D = ${EN.num(u.ks.D, 4)} with n = ${EN.int(u.n)}, p = ${EN.p(u.ks.p, u.ks.log10p)} (${verdictEn(u.ks.p)}).`,
  },
  tryBuild: {
    intro: [
      'Definition B in practice: steps of length dt = p/λ, in each an arrival with probability p, independently. The count in (0, T] is then binomial, Bin(n, p) with n = λT/p steps and mean np = λT, and the gap is dt times a geometric number of steps. As p shrinks the binomial becomes Poisson (Poisson\'s limit theorem, 1837) and the geometric gap becomes exponential: the process of coin tosses becomes the Poisson process.',
      'The slider changes p. The first chart shows the counts of many grids against the Poisson and the binomial probabilities, the second the gaps of one grid against Exp(λ) (zoom near 0 to see the steps), the third how far the grid is from the process for every p: the total variation distance between the two laws of the count, its bound by Barbour and Hall (1984), and the largest distance between the distribution functions of the gaps. Every distance falls in proportion to p.',
    ],
    pLabel: (p, dt) => `Probability of an arrival in a step p = ${EN.plain(p)} (step dt = ${EN.sig(dt, 3)} s)`,
    countsTitle: (n, p, R) => `The count of ${EN.int(R)} grids of ${EN.int(n)} steps with p = ${EN.plain(p)}, against Poisson and Bin(${EN.int(n)}, ${EN.plain(p)})`,
    gapsTitle: (dt) => `The gaps of one grid (multiples of dt = ${EN.sig(dt, 3)} s) against Exp(λ)`,
    distancesTitle: (lambdaT) => `How far the grid is from the process, for λT = ${EN.num(lambdaT, 0)}`,
    tableTitle: 'The distances, p by p',
    cols: { p: 'p', n: 'Steps n', tv: 'Total variation', bound: 'Barbour-Hall bound', gap: 'Gaps: KS distance' },
    formulas: 'count:  Bin(n, p) with n = λT/p   →   Poisson(λT)   as p → 0\nd_TV(Bin(n, p), Poisson(np)) ≤ p (1 - e^(-np))   (Barbour and Hall, 1984)\ngap:    dt · Geometric(p)  with  P(gap > x) = (1 - p)^floor(x/dt)   →   e^(-λx)',
    readout: (g, d) => `With p = ${EN.plain(g.p)}: ${EN.int(g.n)} steps; total variation between Bin(n, p) and Poisson(λT) ${EN.sig(g.tv, 3)} (bound ${EN.sig(g.barbourHall, 3)}); largest distance between the distribution functions of the gaps ${EN.sig(g.gap, 3)}. The ${EN.int(g.R)} counts have mean ${EN.num(d.mean, 2)} and variance ${EN.num(d.variance, 2)}, against np(1 - p) = ${EN.num(g.mu * (1 - g.p), 2)} for the binomial and λT = ${EN.num(g.mu, 0)} for Poisson: the binomial variance is smaller by the factor 1 - p, which tends to 1.`,
  },
  superposition: {
    intro: 'Two results make the Poisson process the model of network traffic for an intrusion detector. Superposition: the benign traffic and an attack, each Poisson and independent of the other, add up to a Poisson process. Thinning: the arrivals of a Poisson process, each kept with probability p independently, form a Poisson process of rate pλ, and the ones left are another Poisson process, independent of the first.',
    theorems: [
      'Superposition. If N_1 and N_2 are independent Poisson processes of rates λ_1 and λ_2, N_1 + N_2 is a Poisson process of rate λ_1 + λ_2, and each of its arrivals comes from the second with probability λ_2/(λ_1 + λ_2), independently of the others. Proof: increments stay independent and stationary, and a sum of independent Poisson counts is Poisson with the sum of the means (the generating function e^(λ_1 t(s - 1)) e^(λ_2 t(s - 1)) = e^((λ_1 + λ_2) t(s - 1))). The first arrival is the minimum of two independent exponentials: P(X_2 < X_1) = ∫ λ_2 e^(-λ_2 x) e^(-λ_1 x) dx = λ_2/(λ_1 + λ_2), the race of two exponentials.',
      'Thinning. If every arrival of a Poisson process of rate λ is kept with probability p, independently of everything else, the kept arrivals and the others are two independent Poisson processes of rates pλ and (1 - p)λ. Proof: given N(t) = n, the kept ones are Bin(n, p), so P(N_A = a, N_B = b) = e^(-λt)(λt)^(a+b)/(a+b)! · C(a+b, a) p^a (1 - p)^b = [e^(-pλt)(pλt)^a/a!] · [e^(-(1-p)λt)((1-p)λt)^b/b!]: the joint law factorises, so the two counts are independent and Poisson.',
      'The word "independently" is the whole theorem. A sampler that keeps one packet every n, as some flow exporters do, thins deterministically: its gaps are sums of n exponentials, Gamma(n, λ), with coefficient of variation 1/√n instead of 1, and its counts move together with the others. The chart of the counts shows it: the random thinning gives a cloud with no slope, the regular one a line.',
    ],
    formulas: 'N_1 + N_2 ~ PP(λ_1 + λ_2),   P(first arrival from N_2) = λ_2/(λ_1 + λ_2)\nthinning with p:  N_A ~ PP(pλ),  N_B ~ PP((1 - p)λ),  N_A independent of N_B\none every n:      gaps ~ Gamma(n, λ),   cv = 1/√n',
    benignLabel: (v) => `Benign traffic λ_1: ${EN.plain(v)} per second`,
    attackLabel: (v) => `Attack λ_2: ${EN.plain(v)} per second`,
    pLabel: (p) => `Thinning: kept with probability p = ${EN.plain(p)}, or one every ${EN.int(Math.round(1 / p))}`,
    newDraw: 'Other paths',
    superTitle: (a, b) => `The benign traffic (${EN.plain(a)}/s), the attack (${EN.plain(b)}/s) and their sum, as counts`,
    mergedTitle: (rate) => `The gaps of the sum against the density of Exp(${EN.plain(rate)})`,
    thinTitle: (p, R) => `${EN.int(R)} repetitions: arrivals kept against arrivals left, at random with p = ${EN.plain(p)} and one every ${EN.int(Math.round(1 / p))}`,
    tableTitle: 'The checks of the two theorems',
    cols: { check: 'What is checked', value: 'Measured', theory: 'Theory', p: 'p' },
    rows: {
      merged: 'Gaps of the sum against Exp(λ_1 + λ_2), KS distance',
      rejections: (R) => `KS tests of the sum that reject at 5%, in ${EN.int(R)} repetitions`,
      share: 'Share of attacks among the arrivals of the path',
      first: (R) => `First arrival is an attack, in ${EN.int(R)} repetitions`,
      counts: (R) => `Counts of the sum in ${EN.int(R)} repetitions, χ² against Poisson`,
      random: 'Random thinning: gaps against Exp(pλ), KS distance',
      regular: 'One every n: gaps against Exp(pλ), KS distance',
      cvRandom: 'Random thinning: coefficient of variation of the gaps',
      cvRegular: 'One every n: coefficient of variation of the gaps',
      corrRandom: 'Random thinning: correlation of kept and left counts',
      corrRegular: 'One every n: correlation of kept and left counts',
    },
    result: (s, r, t, c) => `The path of the sum has ${EN.int(s.times.length)} arrivals, ${EN.int(s.attack.length)} of them attacks (${EN.pct(s.share)} against ${EN.pct(s.expected)}). Its gaps against Exp(${EN.plain(s.rate)}): D = ${EN.num(s.ks.D, 4)}, p = ${EN.p(s.ks.p, s.ks.log10p)}${s.ks.p < SIGNIFICANCE ? `: this path is one of the ${EN.pct(SIGNIFICANCE, 0)} that reject a true hypothesis, as the ${EN.int(r.mergedRejections)} rejections in ${EN.int(r.R)} repetitions (${EN.pct(r.mergedRejections / r.R)}) show` : ''}. The first arrival is an attack in ${EN.pct(r.share)} of the repetitions, against λ_2/(λ_1 + λ_2) = ${EN.pct(r.expected)}. Random thinning with p = ${EN.plain(c.p)}: gaps with coefficient of variation ${EN.num(t.cvRandom, 3)}, KS p = ${EN.p(t.ksRandom.p, t.ksRandom.log10p)}, counts correlated ${EN.num(r.random.m.r, 3)}; one every ${EN.int(t.every)}: coefficient of variation ${EN.num(t.cvRegular, 3)} against 1/√${EN.int(t.every)} = ${EN.num(1 / Math.sqrt(t.every), 3)}, KS p = ${EN.p(t.ksRegular.p, t.ksRegular.log10p)}, counts correlated ${EN.num(r.regular.m.r, 3)}.`,
    security: 'For a detector this means two things. The rate of the alarms of a mixture is the sum of the rates, so an attack shows up as an increase of the rate before any single connection looks wrong; and a random sample of the traffic keeps the Poisson structure that the tests rely on, while a sample of one packet every n does not.',
  },
  lab: {
    intro: [
      'Simulated arrivals are Poisson by construction. Real ones? My thesis ran a small laboratory: twenty benign hosts that contact web servers, and a scanner running nmap with the timing templates -T4 (aggressive) and -T1 (sneaky), captured at the gateway and turned into connection logs by Zeek. Here the arrivals of those logs are put to the test of 1.3.',
      `How the traffic was made matters. Every benign host contacts 200 web servers one after the other: it opens a connection, waits for it to succeed or to fail (one destination in five does not exist, and the timeout is 1 second), then pauses for a uniform time between 10 and 50 milliseconds. nmap -T4 sends its probes in parallel bursts; -T1 waits ${T1_DELAY} seconds between one probe and the next. None of the three is a Poisson process, and the tests should see it.`,
    ],
    streamLabel: 'Stream',
    hostLabel: 'Host',
    palm: (f) => `The merged traffic of many hosts is a case of a classical result (Palm, 1943; Khintchine, 1955): the superposition of many independent sparse streams, whatever the law of their gaps, tends to a Poisson process. While all ${f.hosts} hosts are active, from ${EN.num(f.from, 2)} to ${EN.num(f.to, 2)} seconds, the merged gaps have coefficient of variation ${EN.num(f.active.cv, 3)}, close to the 1 of Poisson, against values between ${EN.num(f.cvMin, 2)} and ${EN.num(f.cvMax, 2)} for a single host. Over the whole capture it is ${EN.num(f.merged.cv, 2)}, because the hosts end one after another until ${EN.num(f.end, 2)} seconds and the rate falls with them: a process whose rate changes in time is not a Poisson process, even when each stretch of it is close to one. Even while all are active the rate is not quite constant: about ${EN.int(f.rateStart)} connections per second in the first two seconds, when the ${f.hosts} hosts start together, and ${EN.int(f.rateRest)} afterwards. With ${EN.int(f.active.n)} gaps, the tests see differences that small.`,
    estimated: `One caution. The rate of real data is not known: it is estimated as 1/mean, and the KS test with a parameter estimated from the same data is too lenient if read with Kolmogorov's law (its statistic comes out smaller). The right p-value is Lilliefors' (1969): the law of D with the rate estimated, which does not depend on the rate, obtained here by simulating ${EN.int(LILLIEFORS_B)} exponential samples of the same size. With ${EN.int(LILLIEFORS_B)} samples the smallest p-value it can give is ${EN.p(1 / (LILLIEFORS_B + 1))}.`,
    histTitle: (name) => `${name}: the gaps against the exponential with the same mean, up to the 99th percentile`,
    qqTitle: (name) => `${name}: quantile plot against the fitted exponential, up to the 99th percentile`,
    rateTitle: (name) => `${name}: arrivals per second in 40 windows, against the mean rate`,
    tableTitle: 'Every stream against the exponential model',
    cols: { stream: 'Stream', n: 'n', mean: 'Mean (s)', cv: 'CV', short: '< mean/10', D: 'D', p: 'p, λ known', lilliefors: 'p, Lilliefors', lb: 'p, Ljung-Box' },
    tableNote: (expected) => `n: the gaps; mean: the mean gap; CV: the coefficient of variation (1 for Poisson); < mean/10: the share of gaps shorter than a tenth of the mean (${EN.pct(expected)} for an exponential); D: the KS distance from the exponential with the same mean; p with λ known: the p-value of Kolmogorov's law, too lenient here; p of Lilliefors: the right one, with λ estimated; p of Ljung-Box: the autocorrelation up to lag 10.`,
    result: (row, l, name) => `${name}: ${EN.int(row.n)} gaps with mean ${EN.sig(row.mean, 4)} s; coefficient of variation ${EN.num(row.cv, 3)} against 1 for Poisson; gaps shorter than a tenth of the mean ${EN.pct(row.shortShare)} against ${EN.pct(row.shortExpected)}; KS distance from the fitted exponential ${EN.num(row.ks.D, 4)}${l ? `, Lilliefors p = ${EN.p(l.p)} (${l.above} of ${EN.int(l.B)} simulated samples went as far)` : ''}; Ljung-Box p = ${EN.p(row.lb.p, row.lb.log10p)}.`,
    reading: (f) => `Every stream rejects the exponential model, each for a reason that can be seen. The benign hosts have coefficients of variation between ${EN.num(f.cvMin, 2)} and ${EN.num(f.cvMax, 2)}. Most of their gaps are the pause of 10 to 50 milliseconds plus a short connection; between ${f.longMin} and ${f.longMax} per host last about a second (the contacts to a nonexistent address that waited for the timeout: the others fail at once, because the gateway answers that the address is unreachable); none is shorter than ${EN.num(1000 * f.minGap, 1)} milliseconds. So there are too few short gaps (below a tenth of the mean: between ${EN.pct(f.shortMin)} and ${EN.pct(f.shortMax)} of them, against ${EN.pct(f.shortExpected)} for an exponential) and too many long ones. The scanner is the opposite in its two modes. With -T4 it sends its probes in bursts: ${EN.pct(f.t4.shortShare)} of its gaps are below a tenth of the mean, and the coefficient of variation is ${EN.num(f.t4.cv, 2)}. With -T1 it follows a clock: of its ${f.t1n} gaps, ${f.t1multiples[0]} are ${T1_DELAY} seconds, ${f.t1multiples[1]} are ${2 * T1_DELAY} and ${f.t1multiples[2]} are ${3 * T1_DELAY}, to within 50 milliseconds, and ${f.t1near0} are shorter than a millisecond (probes sent together); its coefficient of variation is ${EN.num(f.t1.cv, 2)}, below the 1 of a Poisson process.`,
    security: `This is why a test of the gaps is a detector. A scanner that hides behind a low rate, as -T1 does, gives itself away by its clock: its gaps are multiples of its delay, and the test of the gaps rejects the exponential model with only a few dozen of them, although one connection every ${T1_DELAY} seconds is below any threshold on the rate. Traffic in bursts, the other way round, is what the classic study of Paxson and Floyd (1995) found in wide-area networks: the arrivals of user sessions are close to Poisson, the connections and the packets inside them are not.`,
    citation: `Data: ${LAB.thesis}. The thesis, its PDF and its zip are at ${LAB.url}; the logs are the Zeek files data/lab/benign/conn.log, data/lab/nmap-T4/conn.log and data/lab/nmap-T1/conn.log of the zip, read into the page with their SHA-256 fingerprints.`,
    thesisLink: 'The thesis (PDF, zip and code)',
    zipLink: 'The zip of the thesis',
    files: (f) => Object.values(f).map((v) => `${v.path}: ${EN.int(v.connections)} connections, SHA-256 ${v.sha256.slice(0, 16)}...`),
    pending: 'Lilliefors\' p-values are being simulated...',
  },
  cauchy: {
    intro: `Part 1.B asks to prove the Cauchy-Schwarz inequality, which is what normalizes r, and optionally its generalization, Hölder's inequality. For vectors x, y of R^n, with the dot product x·y = x_1 y_1 + ... + x_n y_n and the norm ‖x‖ = √(x·x):`,
    theorem: `Theorem (Cauchy-Schwarz). |x·y| ≤ ‖x‖ ‖y‖, with equality if and only if x and y are linearly dependent, that is if one of them is a multiple of the other.`,
    proofsIntro: `Three proofs, each with an idea that comes back later: a polynomial of degree two that is never negative, an orthogonal projection, a sum of squares.`,
    formulas: `Proof 1 (the discriminant, Schwarz's idea). If y = 0 both sides are 0.
Otherwise, for every real t,
   q(t) = ‖x - t y‖² = ‖y‖² t² - 2 (x·y) t + ‖x‖² ≥ 0.
A parabola with a positive coefficient of t² that never goes below zero
has at most one real root, so its discriminant is not positive:
   Δ/4 = (x·y)² - ‖x‖² ‖y‖² ≤ 0,   that is   |x·y| ≤ ‖x‖ ‖y‖.
Equality: Δ = 0, that is q(t*) = ‖x - t* y‖² = 0 for some t*, that is
x = t* y.

Proof 2 (the projection). With y ≠ 0 let t* = x·y / ‖y‖² and z = x - t* y.
Then z·y = x·y - t* ‖y‖² = 0: z is orthogonal to y, and x = t* y + z.
By Pythagoras
   ‖x‖² = t*² ‖y‖² + ‖z‖² = (x·y)² / ‖y‖² + ‖z‖² ≥ (x·y)² / ‖y‖²,
which is the inequality; equality holds when z = 0. It is the same t*
that minimizes q(t): the least squares line through the origin, with y
as the regressor and x as the response, and ‖z‖² = q(t*) its residual
sum of squares.

Proof 3 (Lagrange's identity). Expanding the products,
   ‖x‖² ‖y‖² - (x·y)² = Σ_i Σ_j (x_i² y_j² - x_i y_i x_j y_j)
                      = ½ Σ_i Σ_j (x_i y_j - x_j y_i)²
                      = Σ_(i<j) (x_i y_j - x_j y_i)²,
a sum of squares, hence not negative. It is 0 only if all the minors
x_i y_j - x_j y_i vanish, that is if x and y are proportional. For n = 2
there is a single term, (x_1 y_2 - x_2 y_1)²: the area of the
parallelogram of x and y, squared.`,
    after: (f) => [
      `The first two proofs do not look at the coordinates: they only use that x·y is bilinear and symmetric and that x·x ≥ 0. This is why the inequality holds in every space with an inner product, and also with a product that is only positive semidefinite. For square integrable functions it becomes (∫ f g)² ≤ ∫ f² ∫ g², the form of Bunyakovsky and of Schwarz; for random variables with a finite second moment, with the product E[XY], it becomes E[XY]² ≤ E[X²] E[Y²]; applied to X - E[X] and Y - E[Y], with the product Cov(X, Y), it becomes Cov(X, Y)² ≤ Var(X) Var(Y). This last one is the form that normalizes r (1.9).`,
      `On the data of the page: the logarithms of the bytes sent and received of the ${EN.int(f.n)} connections of NSL-KDD, taken as two vectors x and y with ${EN.int(f.n)} coordinates, have x·y = ${EN.sig(f.dot, 6)} and ‖x‖ ‖y‖ = ${EN.sig(f.normX * f.normY, 6)}: the ratio |x·y|/(‖x‖ ‖y‖) is ${EN.num(f.cosine, 4)}. With the means taken away, the same ratio is r = ${EN.num(f.r, 4)}. Cauchy-Schwarz bounds both; the first is larger because two vectors with all their coordinates non-negative always form an angle of at most 90 degrees, even when the two variables are loosely related.`,
    ],
  },
  tryVectors: {
    intro: [
      `Drag the tips of x and of y. The coordinates lie on a grid of quarters, so every product below is exact. The coloured region is the parallelogram of x and y: its area squared is ‖x‖² ‖y‖² - (x·y)², how far the inequality is from equality. The chart below is the parabola q(t) = ‖x - t y‖² of the first proof: it never goes below zero, and it touches zero only when x and y are aligned, that is when the parallelogram becomes flat.`,
      'From the keyboard, with the drawing selected: the arrows move the chosen tip by a quarter, Page Up and Page Down choose the other vector.',
    ],
    canvasLabel: 'Two vectors of the plane to drag: arrows to move the chosen tip, Page Up and Page Down to choose the other vector',
    names: { x: 'coordinate 1', y: 'coordinate 2' },
    handle: (id, x, y) => `${id} = (${EN.plain(x)}, ${EN.plain(y)})`,
    parabolaTitle: 'q(t) = ‖x - t y‖², the parabola of the first proof',
    readout: (f, x, y) => {
      if (f.xx === 0) return `x is the zero vector: x·y = 0 = ‖x‖ ‖y‖, equality holds (x = 0 y), and q(t) = ‖y‖² t² touches zero at t = 0.`;
      const det = x[0] * y[1] - x[1] * y[0];
      const head = `x·y = ${EN.plain(f.dot)} and ‖x‖ ‖y‖ = ${EN.short(f.product, 5)}`;
      if (f.gap === 0) return `${head}: x and y are aligned, |x·y| = ‖x‖ ‖y‖ and cos θ = ${EN.num(f.cos, 0)}. The parallelogram is flat and q(t) touches zero at t* = ${EN.short(f.t, 5)}: x = t* y.`;
      return `${head}: |x·y| < ‖x‖ ‖y‖, and their ratio is cos θ = ${EN.num(f.cos, 4)} (θ = ${EN.num(f.angle, 1)}°). ‖x‖² ‖y‖² - (x·y)² = ${EN.plain(f.xx * f.yy)} - ${EN.plain(f.dot * f.dot)} = ${EN.plain(f.gap)} = (x_1 y_2 - x_2 y_1)² = ${det < 0 ? `(${EN.plain(det)})` : EN.plain(det)}², the area of the parallelogram squared. q(t) has its minimum ‖z‖² = ${EN.short(f.least, 5)} at t* = ${EN.short(f.t, 5)}.`;
    },
    reset: 'Back to the starting vectors',
  },
  normalization: {
    intro: `Pearson's coefficient is r = S_xy/√(S_xx S_yy), with S_xy = Σ (x_i - x̄)(y_i - ȳ), S_xx = Σ (x_i - x̄)² and S_yy = Σ (y_i - ȳ)². They are dot products of the centred vectors u = (x_1 - x̄, ..., x_n - x̄) and v = (y_1 - ȳ, ..., y_n - ȳ): S_xy = u·v, S_xx = ‖u‖², S_yy = ‖v‖². So r = u·v/(‖u‖ ‖v‖) is the cosine of the angle between u and v, and Cauchy-Schwarz says exactly that -1 ≤ r ≤ 1. This is the normalization the assignment speaks of: dividing the covariance by the product of the standard deviations brings the number into [-1, 1], and the two ends have a precise meaning.`,
    formulas: `r = u·v / (‖u‖ ‖v‖) = cos θ,     |r| ≤ 1     (Cauchy-Schwarz for u and v)
|r| = 1  ⟺  v = t u for some t ≠ 0  ⟺  y_i = ȳ + t (x_i - x̄) for every i:
           the points lie on a line, increasing if r = 1,
           decreasing if r = -1
SSE = Σ (y_i - a - b x_i)² = S_yy (1 - r²) = ‖z‖²,   z = v - t* u
           (proof 2): 1 - r² is the part of ‖v‖² that the projection
           on u does not explain
In the population: Cov(X, Y)² ≤ Var(X) Var(Y), so |ρ| ≤ 1.`,
    triangles: `The case of equality is the point: r = ±1 does not mean "very correlated", it means that the points lie exactly on a line. And Lagrange's identity says more: it says how far from equality we are, as a sum of terms with a geometric meaning.`,
    trianglesFormulas: `Lagrange on the centred vectors:
   S_xx S_yy - S_xy²
      = Σ_(i<j) ((x_i - x̄)(y_j - ȳ) - (x_j - x̄)(y_i - ȳ))²
      = Σ_(i<j) (2 A_Gij)²,
   with A_Gij the area of the triangle whose corners are the centroid
   G = (x̄, ȳ) and the points i and j.
Cauchy-Binet on the matrix M = [1, x, y] with n rows:
   det(M'M) = n (S_xx S_yy - S_xy²) = Σ_(i<j<k) det(M_ijk)²
            = Σ_(i<j<k) (2 A_ijk)²,
   with A_ijk the area of the triangle of the points i, j, k
   (M_ijk: the rows i, j, k of M).
Hence
   1 - r² = Σ_(i<j<k) (2 A_ijk)² / (n S_xx S_yy)
          = Σ_(i<j) (2 A_Gij)² / (S_xx S_yy):
r = ±1 exactly when every triangle is flat.`,
    anscombe: `Anscombe's quartet is built on purpose: four sets of 11 points with the same r to the third digit and different shapes. The areas of their 165 triangles are different, but the sum of the squares is almost the same in the four sets, because r, S_xx and S_yy are; and the Cauchy-Binet identity holds digit by digit, checked in exact arithmetic on the decimal digits of the data.`,
    tableTitle: "Anscombe's quartet in triangles",
    cols: { set: 'Set', r: 'r', oneMinus: '1 - r²', sum: 'Σ (2A)²', denominator: 'n S_xx S_yy', ratio: 'Σ (2A)² / (n S_xx S_yy)', exact: 'Exact' },
    exact: (a, b) => `${a ? 'yes' : 'no'}, ${b ? 'yes' : 'no'}`,
    tableNote: `Σ (2A)²: the sum of the squares of twice the areas of the 165 triangles of the points taken three at a time; exact: the two identities (Cauchy-Binet, and Lagrange with the centroid) checked on whole numbers, with the decimal digits of the data.`,
    lawIntro: `What a value of r means depends on n. If X and Y are normal and independent, r has an exact law (Fisher, 1915), the same that lies behind the test of r = 0:`,
    lawFormulas: `f_n(r) = (1 - r²)^((n - 4)/2) / B(1/2, (n - 2)/2),     -1 < r < 1
equivalently  (1 + r)/2 ~ Beta(n/2 - 1, n/2 - 1),
or            t = r √(n - 2) / √(1 - r²) ~ Student's t
              with n - 2 degrees of freedom;
E[r] = 0,   Var(r) = 1/(n - 1).
For n = 4 the density is constant, 1/2: r is uniform on (-1, 1).`,
    lawWhy: `The case n = 4 has a geometric reason. Once centred, u and v lie in the subspace of dimension n - 1 orthogonal to (1, ..., 1), and if Y is normal with constant variance the direction of v is uniform on the sphere of that subspace, independent of u. Then r is the cosine between a fixed direction and a uniform one, that is a coordinate of a uniform point on the sphere; for n = 4 the sphere is that of R³, and by Archimedes' hat-box theorem (the area of a band of the sphere between two parallel planes depends only on their distance) that coordinate is uniform on (-1, 1). With more points the sphere has more dimensions and the law narrows around 0.`,
    sizeLabel: 'Number of pairs n',
    chartTitle: (n, R) => `r of n = ${n} independent pairs, ${EN.int(R)} repetitions, against the exact law`,
    chartNote: (R) => `Every repetition draws n pairs of independent normals from the stream 'null-r' of the generator (first the n x, then the n y) and computes their r; the KS test compares the ${EN.int(R)} values with the exact distribution function.`,
    readout: (law) => `n = ${law.n}: the mean of the ${EN.int(law.R)} values of r is ${EN.num(law.mean, 4)} (0 in theory), their variance ${EN.num(law.variance, 4)} against 1/(n - 1) = ${EN.num(law.theoryVariance, 4)}; the KS distance from the exact law is D = ${EN.num(law.ks.D, 4)}, p = ${EN.p(law.ks.p, law.ks.log10p)}.`,
    after: (p4, p30) => `The same law, read on another scale, is that of the t statistic of the test of independence of Homework #8 and of 1.6. And it says that the same r means different things: |r| ≥ 0.5 happens with probability ${EN.num(p4, 4)} with 4 independent pairs, and with probability ${EN.num(p30, 4)} with 30.`,
  },
  tryTriangles: {
    intro: [
      `The page opens on the points of Anscombe's set I. Drag them: a click on an empty place adds a point, a double click removes it (from ${LIMITS.points[0]} to ${EDITOR_MAX} points). The triangles that the points form three at a time are drawn so transparent that the colour darkens only where many overlap; the sum of the squares of their areas, doubled and divided by n S_xx S_yy, is 1 - r². Put the points on a line and the triangles vanish: r becomes ±1. With "the centroid" the triangles are those that every pair of points forms with G, and the sum is divided by S_xx S_yy.`,
      `Beyond ${TRIANGLES_EXACT_MAX} points the drawing shows the 2,300 largest triangles and the exact check stops; the sum still runs over all of them.`,
    ],
    canvasLabel: 'The points of the triangles, to drag: arrows to move the chosen point, Page Up and Page Down to choose another, + to add one, Delete to remove it',
    point: (i, x, y) => `Point ${i + 1}: (${EN.plain(x)}, ${EN.plain(y)})`,
    modeLabel: 'Triangles',
    modes: { triples: 'of the points three at a time (Cauchy-Binet)', centroid: 'with the centroid (Lagrange)' },
    summary: (t) => {
      if (!t) return `At least ${LIMITS.points[0]} points are needed.`;
      if (t.constant) return 'One of the two coordinates has a single value: r does not exist.';
      const what = t.centroid ? `The ${EN.int(t.count)} triangles with the centroid have Σ (2A)² = ${EN.sig(t.sum, 7)}; divided by S_xx S_yy = ${EN.sig(t.denominator, 7)}` : `The ${EN.int(t.count)} triangles have Σ (2A)² = ${EN.sig(t.sum, 7)}; divided by n S_xx S_yy = ${EN.sig(t.denominator, 7)}`;
      const exact = t.exact === null ? `the exact check is made up to ${TRIANGLES_EXACT_MAX} points` : `in exact arithmetic the identity ${t.exact ? 'holds' : 'fails'}`;
      return `n = ${EN.int(t.n)}: r = ${EN.num(t.r, 6)}, 1 - r² = ${EN.num(t.oneMinus, 6)}. ${what} it gives ${EN.num(t.ratio, 6)}, the same number; the largest triangle alone makes ${EN.pct(t.largestShare)} of it. ${exact[0].toUpperCase()}${exact.slice(1)}.`;
    },
    reset: "Back to Anscombe's set I",
  },
  holder: {
    intro: `Cauchy-Schwarz measures x and y with the same norm, the Euclidean one. Hölder measures them with two different norms, as long as they are conjugate: for 1 ≤ p ≤ ∞ and q with 1/p + 1/q = 1 (q = ∞ if p = 1, and the other way round),`,
    formulas: `‖x‖_p = (|x_1|^p + ... + |x_n|^p)^(1/p),     ‖x‖_∞ = max |x_i|,
|x·y| ≤ Σ |x_i y_i| ≤ ‖x‖_p ‖y‖_q          (Rogers, 1888; Hölder, 1889).
p = q = 2 is Cauchy-Schwarz; p = 1, q = ∞ says
|Σ x_i y_i| ≤ max |y_i| · Σ |x_i|.`,
    youngIntro: `The proof goes through an inequality between two numbers, Young's:`,
    youngFormulas: `For a, b ≥ 0 and 1 < p < ∞:   a b ≤ a^p/p + b^q/q,
equal if and only if a^p = b^q, that is b = a^(p-1).
First proof (the concavity of the logarithm). For a, b > 0,
   log(a^p/p + b^q/q) ≥ (1/p) log a^p + (1/q) log b^q = log(a b):
   Jensen's inequality for the logarithm, which is concave, with the
   weights 1/p and 1/q, equal only if a^p = b^q (the logarithm is
   strictly concave).
Second proof (the areas). The curve s = t^(p-1) and its inverse
   t = s^(q-1) ((p - 1)(q - 1) = 1) separate two regions:
   the one under the curve up to a has area ∫_0^a t^(p-1) dt = a^p/p,
   the one at its left up to b has area ∫_0^b s^(q-1) ds = b^q/q.
   Together they cover the rectangle [0, a] x [0, b], of area a b, with
   a leftover that vanishes only if the corner (a, b) lies on the curve.`,
    proofIntro: `From Young to Hölder a normalization is enough, and the case of equality says which vector makes the inequality an equality:`,
    proofFormulas: `If x = 0 or y = 0 there is nothing to prove. Otherwise apply Young to
a = |x_i| / ‖x‖_p and b = |y_i| / ‖y‖_q and sum over i:
   Σ |x_i y_i| / (‖x‖_p ‖y‖_q)
      ≤ (1/p) Σ |x_i|^p / ‖x‖_p^p + (1/q) Σ |y_i|^q / ‖y‖_q^q
      = 1/p + 1/q = 1.
Equality: every Young is an equality,
   |y_i|^q / ‖y‖_q^q = |x_i|^p / ‖x‖_p^p,
that is |y_i| is proportional to |x_i|^(p-1); and |x·y| = Σ |x_i y_i|
needs the signs of x_i y_i all equal. The vector of the equality with
‖y*‖_q = 1 is the dual of x:
   y*_i = sign(x_i) |x_i|^(p-1) / ‖x‖_p^(p-1),     x·y* = ‖x‖_p,
so ‖x‖_p = max { x·y : ‖y‖_q ≤ 1 }: the norm of ℓ^p is the dual norm of
that of ℓ^q. (p = 1: y* = sign(x); p = ∞: y* = sign(x_k) e_k, with k the
largest coordinate in absolute value.)`,
    consequencesIntro: `Three consequences, all used further on:`,
    consequences: `Minkowski, the triangle inequality of ‖·‖_p (this is why it is a norm):
   ‖x + y‖_p = max_(‖z‖_q ≤ 1) (x + y)·z
             ≤ max_z x·z + max_z y·z = ‖x‖_p + ‖y‖_p.
The comparison of the norms, for 1 ≤ p ≤ r ≤ ∞ in R^n:
   ‖x‖_r ≤ ‖x‖_p ≤ n^(1/p - 1/r) ‖x‖_r
   (the second is Hölder for |x|^p and 1, with the exponent r/p).
Lyapunov, the moments: for 0 < p < r, with the power means
   M_p = (Σ |x_i|^p / n)^(1/p),   M_p ≤ M_r,
   and for a random variable (E|X|^p)^(1/p) ≤ (E|X|^r)^(1/r):
   Hölder with the exponents r/p and r/(r - p) applied to |X|^p and 1.
Log-convexity: log ‖x‖_(1/θ) is convex in θ in [0, 1] (Hölder again),
   so the ratio |x·y| / (‖x‖_p ‖y‖_q), read at θ = 1/p, is log-concave:
   it has a single peak.`,
    meansText: (c) => `The power means grow with p, and the chart shows them divided by the largest value M_∞ for four columns of NSL-KDD (bytes and durations in logarithms). A column concentrated on a few large values starts low and rises late: the duration, zero in ${EN.pct(c[0].zeros)} of the connections, has M_1 at ${EN.pct(c[0].ratios[8])} of its maximum; same_srv_rate, almost always close to its maximum 1, starts from ${EN.pct(c[3].ratios[8])}. No curve goes down: that is Lyapunov.`,
    meansTitle: 'The power means M_p / M_∞ of four columns of NSL-KDD',
    meansTableTitle: 'The power means, in the values of the columns',
    meansCols: { column: 'Column', m1: 'M_1', m2: 'M_2', m4: 'M_4', m16: 'M_16', max: 'M_∞ (largest)', zeros: 'Zeros' },
    column: (c) => (['duration', 'src_bytes', 'dst_bytes'].includes(c) ? `log10(1 + ${c})` : c),
    ratioText: (rows, p0) => `The next chart shows the ratio |x·y|/(‖x‖_p ‖y‖_q) for the two vectors of 1.8 (the logarithms of the bytes sent and received) as a function of θ = 1/p. It stays below 1 for every p, as Hölder says, and it has a single peak: at θ = 1/2 (p = q = 2) it is ${EN.num(rows[2].ratio, 4)}, the Cauchy-Schwarz ratio of 1.8; at the ends, p = ∞ and p = 1, it drops to ${EN.num(rows[5].ratio, 4)} and ${EN.num(rows[0].ratio, 4)}. The dashed curve uses, instead of y, the partner of x for p0, y = |x|^(p0 - 1): for that pair Hölder with p = p0 is an equality, and the curve touches 1 exactly at θ = 1/p0 (p0 = ${p0} as the page opens). Drag the line to change p0.`,
    ratioTitle: (p0) => `Hölder's ratio against θ = 1/p, for the bytes of NSL-KDD and for the partner of p0 = ${EN.plain(p0)}`,
    tableTitle: 'Hölder and Minkowski on the bytes of NSL-KDD',
    cols: { p: 'p', q: 'q', normX: '‖x‖_p', normY: '‖y‖_q', dot: '|x·y|', ratio: 'Ratio', sum: '‖x + y‖_p', bound: '‖x‖_p + ‖y‖_p' },
    tableNote: `One row for every p: the two sides of Hölder and their ratio, and the two sides of Minkowski. The pointer on a row shows its point on the chart, and the other way round.`,
    security: (f) => [
      `In security the duality of Hölder answers a precise question. A linear detector gives a connection z the score s(z) = b + w·z and raises the alarm when s(z) > 0. An attacker can change their connection by a small δ in some norm, ‖δ‖_p ≤ ε. How much can they lower the score? By Hölder w·δ ≥ -‖w‖_q ‖δ‖_p ≥ -ε ‖w‖_q, and the case of equality says which move is the best: δ* = -ε y*, with y* the dual of w for the norm q. So the attack succeeds if and only if s(z) ≤ ε ‖w‖_q, and the ℓ^p distance of the connection from the threshold is s(z)/‖w‖_q. With p = ∞ (every coordinate changes by at most ε) the move is δ* = -ε sign(w): the "fast gradient sign method" of Goodfellow, Shlens and Szegedy (2015), exact for a linear model; with p = 1 it is best to move only the coordinate with the largest weight in absolute value.`,
      `On the data: a least squares linear detector on the standardized columns of NSL-KDD (bytes and durations in logarithms, the alarm when the fitted value exceeds 1/2) recognizes ${EN.int(f.detectors.pair.detected)} attacks out of ${EN.int(f.detectors.pair.attacks)} with ${EN.int(f.detectors.pair.falseAlarms)} false alarms using two columns, and ${EN.int(f.detectors.full.detected)} with ${EN.int(f.detectors.full.falseAlarms)} using all fourteen. With fourteen columns ‖w‖_1 = ${EN.num(f.full[0].normW, 3)} is much larger than ‖w‖_2 = ${EN.num(f.full[1].normW, 3)}: with ε = 0.5 standard deviations per column, the attack in the ∞ norm lets ${EN.pct(f.full[0].half)} of the detected attacks through, the one in the 2 norm ${EN.pct(f.full[1].half)}. This is the linear explanation of Goodfellow and colleagues: in many dimensions many small changes, each below ε, add up along w.`,
      `A limit to state: the space is that of the standardized features, not that of the connections. Not every z is a possible connection (bytes do not go below zero, a count is a whole number) and a real attack must remain an attack: the inequality gives the worst case for the detector, not an attack ready to use.`,
    ],
  },
  tryYoung: {
    intro: [
      `The slider chooses p, and q = p/(p - 1), for both drawings. On the left, Young: drag the corner (a, b) of the rectangle. The two coloured areas, a^p/p under the curve and b^q/q at its left, always cover it; the leftover that sticks out of the rectangle vanishes when the corner touches the curve s = t^(p-1), where it snaps.`,
      `On the right, the unit spheres of ℓ^p (solid) and of ℓ^q (dashed): x moves on the first, y on the second, and x·y never exceeds ‖x‖_p ‖y‖_q = 1. The point y* is the dual of x: there equality holds, y snaps to it, and the line y*·z = 1 touches the ball of ℓ^p exactly at x, leaving all of it on one side. With p = 2 the two spheres coincide and y* is x itself; with p = 1 and p = ∞ they become a diamond and a square.`,
      'From the keyboard, with a drawing selected: the arrows move the chosen point, Page Up and Page Down choose another.',
    ],
    pLabel: (p, q) => `p = ${p === Infinity ? '∞' : EN.plain(p)}, q = ${q === Infinity ? '∞' : EN.short(q, 4)}`,
    youngTitle: 'Young: a b ≤ a^p/p + b^q/q',
    ballsTitle: 'The unit spheres of ℓ^p and of ℓ^q',
    youngLabel: "Young's rectangle: drag the corner (a, b), or use the arrows",
    ballsLabel: 'The spheres of ℓ^p and of ℓ^q: drag x and y, arrows to move the chosen point, Page Up and Page Down to choose another',
    corner: (a, b) => `Corner (a, b) = (${EN.short(a, 4)}, ${EN.short(b, 4)})`,
    point: (id, v) => `${id} = (${EN.num(v[0], 3)}, ${EN.num(v[1], 3)})`,
    youngReadout: (y) => {
      if (y.p === 1) return `With p = 1 the curve is the line s = 1 and q = ∞: a b ≤ a as long as b ≤ 1. Here a b = ${EN.short(y.product, 4)} ≤ a = ${EN.short(y.a, 4)}, with equality for b = 1.`;
      if (y.p === Infinity) return `With p = ∞ the curve is the line t = 1 and q = 1: a b ≤ b as long as a ≤ 1. Here a b = ${EN.short(y.product, 4)} ≤ b = ${EN.short(y.b, 4)}, with equality for a = 1.`;
      const equal = y.gap <= 1e-12 * Math.max(1, y.bound);
      return `a = ${EN.short(y.a, 4)}, b = ${EN.short(y.b, 4)}: a b = ${EN.short(y.product, 4)} ${equal ? '=' : '<'} a^p/p + b^q/q = ${EN.short(y.left, 4)} + ${EN.short(y.right, 4)} = ${EN.short(y.bound, 4)}${equal ? ': the corner lies on the curve, b = a^(p-1), and this is the equality.' : `; the leftover is ${EN.short(y.gap, 3)}, and it vanishes for b = a^(p-1) = ${EN.short(y.curve, 4)}.`}`;
    },
    ballsReadout: (b) => `x = (${EN.num(b.x[0], 3)}, ${EN.num(b.x[1], 3)}) with ‖x‖_p = 1, y = (${EN.num(b.y[0], 3)}, ${EN.num(b.y[1], 3)}) with ‖y‖_q = 1: x·y = ${EN.num(b.dot, 4)} ≤ ‖x‖_p ‖y‖_q = 1. ${b.equal ? 'y is the dual of x: x·y = 1, the equality.' : `The dual of x is y* = (${EN.num(b.star[0], 3)}, ${EN.num(b.star[1], 3)}), with x·y* = 1.`}`,
  },
  tryAttack: {
    intro: [
      `The plane shows the connections of NSL-KDD on two standardized columns, the bytes received in logarithms and dst_host_srv_count, the normal ones and the attacks, and the threshold of the linear detector built on those two columns: on the side of the connections with few bytes received and few connections to the same service, the alarm goes off. Drag the attacker's connection (the highlighted point), or pick a place with a click. The coloured region around it is the ℓ^p ball of radius ε, the arrow is the worst move δ*, and the band is where the alarms lie that a move of that size undoes.`,
      `Change the norm: the ball changes shape and the arrow direction, always towards the point of the ball farthest along -w. The chart below counts, for every ε, the share of the detected attacks that the worst move lets through, with the detector on two columns (solid lines) and with the one on fourteen (dashed): the vertical line is the ε of the slider, and it can be dragged too.`,
      'From the keyboard, with the plane selected: the arrows move the connection.',
    ],
    canvasLabel: "The plane of the attack: drag the attacker's connection, or use the arrows",
    names: { x: 'log10(1 + dst_bytes), standardized', y: 'dst_host_srv_count, standardized' },
    pLabel: "The attacker's norm",
    norms: { inf: 'ℓ^∞: every column by at most ε', two: 'ℓ^2: the Euclidean distance', one: 'ℓ^1: the sum of the changes' },
    epsLabel: (eps) => `ε = ${EN.num(eps, 2)} standard deviations`,
    handle: (z, s) => `Connection at (${EN.num(z[0], 2)}, ${EN.num(z[1], 2)}): score s = ${EN.num(s, 3)}`,
    readout: (a, share) => {
      const norm = a.q === Infinity ? '‖w‖_∞' : `‖w‖_${a.q}`;
      const head = `Connection at (${EN.num(a.z[0], 2)}, ${EN.num(a.z[1], 2)}): score s = ${EN.num(a.score, 3)}`;
      if (!a.alarm) return `${head}, below the threshold: no alarm to undo. Move it to the side of the alarms.`;
      const verdict = a.evades ? 'the alarm is gone' : 'the alarm stays';
      return `${head}, alarm. With ‖δ‖_${a.p === Infinity ? '∞' : a.p} ≤ ${EN.num(a.eps, 2)} the worst move lowers s by ε ${norm} = ${EN.num(a.drop, 3)}, to ${EN.num(a.after, 3)}: ${verdict}. It takes ε ≥ s/${norm} = ${EN.num(a.distance, 3)}. With this ε the worst move lets ${EN.pct(share)} of the attacks detected by the two-column detector through.`;
    },
    chartTitle: 'The share of the detected attacks that the worst move lets through, against ε',
    tableTitle: 'The norms of the weights and the distances from the threshold',
    cols: { p: 'Norm', q: 'q', normPair: '‖w‖_q (2 columns)', medianPair: 'Median ε (2 columns)', sharePair: (eps) => `Through with ε = ${EN.num(eps, 2)} (2 columns)`, normFull: '‖w‖_q (14 columns)', medianFull: 'Median ε (14 columns)', shareFull: (eps) => `Through with ε = ${EN.num(eps, 2)} (14 columns)` },
    tableNote: `‖w‖_q: the dual norm of the weights (q = 1 for p = ∞); median ε: the median of s/‖w‖_q among the detected attacks, the size of the attack that is enough for half of them; through: the share of the detected attacks that a move of size ε brings below the threshold.`,
    reset: 'Back to the starting connection',
  },
  parabola: {
    intro: 'The regression exercise of Homework #8 fitted a straight line y = a + b x to a dataset (X, Y) by least squares, and found that r² was both the share of variance explained by the line and the product of the two regression coefficients. Here the line becomes a parabola, y = a + b x + c x²: the same functional with one more coefficient, and a coefficient of determination R² that is no longer the square of a correlation between X and Y.',
  },
  dataset: {
    intro: (q) => `Choose the source of the data. The page opens on the bytes sent and received of the ${EN.int(DATA_SOURCE.records)} connections of NSL-KDD in logarithms, the default dataset of the regression exercise of Homework #8: there the line explained ${EN.pct(q.r2)} of the variance, here the parabola explains ${EN.pct(q.R2)}. Every choice recomputes section 2.`,
    sourceLabel: 'Source',
    nLabel: (v) => `Points: ${EN.int(v)}`,
    cLabel: (v) => `Curvature c: ${EN.num(v, 1)}`,
    sigmaLabel: (v) => `Noise σ: ${EN.num(v, 2)}`,
    shiftLabel: (v) => `x uniform on [${EN.num(v - 1, 2)}, ${EN.num(v + 1, 2)}]`,
    newSample: 'Another sample',
    xLabel: 'X',
    yLabel: 'Y',
    classLabel: 'Connections',
    transformLabel: 'Scale',
    setLabel: 'Set',
    yoursNote: 'The points are those of the box "Try it: the parabola to drag", below: change them there.',
    statsTitle: (label) => `The statistics of ${label}`,
    statsCols: { quantity: 'Quantity', x: 'X', y: 'Y' },
    statsRows: { n: 'Points n', mean: 'Mean', sd: 'Standard deviation (n - 1)', min: 'Minimum', max: 'Maximum', distinct: 'Distinct values' },
    together: (q) => (q.identifiable ? `Line: r = ${EN.num(q.m.r, 4)}, r² = ${EN.num(q.r2, 4)}. Parabola: R² = ${EN.num(q.R2, 4)}. The parabola explains ${EN.num(100 * q.gap, 2)} percentage points of variance more than the line.` : `Line: r = ${EN.num(q.m.r, 4)}, r² = ${EN.num(q.r2, 4)}. x takes only ${q.distinct} distinct values: the parabola is not unique, and R² = r².`),
    chartTitle: (names) => `${names.y} against ${names.x}: the points, the line and the parabola of least squares`,
    weightsNote: 'Equal points are drawn once, with a circle the larger the more times they appear.',
    constant: (name) => `${name} has a single value in these data: no regression exists. Choose another pair or another class.`,
    citation: `Data: ${DATA_SOURCE.dataset}, ${EN.int(DATA_SOURCE.records)} records. Licence: "You may redistribute, republish, and mirror the ISCX NSL-KDD dataset in any form. However, any use or redistribution of the data must include a citation to the NSL-KDD dataset and the paper referenced below." Paper: ${DATA_SOURCE.paper}.`,
    datasetLink: 'The page of the dataset (UNB)',
    paperLink: 'The paper (IEEE)',
    galtonSource: `Data: ${GALTON.source}. The heights of the women, mothers and daughters, are multiplied by 1.08, as Galton did; the open classes at the ends have the values of the data frame.`,
    anscombeSource: 'Data: F. J. Anscombe, "Graphs in Statistical Analysis", The American Statistician 27(1), 1973, 17-21.',
    simulatedNote: (n, c, sigma, shift) => `The simulated sample: ${EN.int(n)} points with x uniform on [${EN.num(shift - 1, 2)}, ${EN.num(shift + 1, 2)}] and y = 1 + x/2 + ${EN.num(c, 1)} x² + ${EN.num(sigma, 2)} Z, Z standard normal, seed ${DEFAULT_SEED}. With x symmetric around 0 the line cannot see c x² at all; moved to the right, x² grows almost linearly with x on the data, and the line catches most of the curvature.`,
  },
  tryParabola: {
    intro: (facts) => [
      `A click on an empty place of the chart adds a point, a point is dragged with the mouse or a finger, a double click removes it (at least ${LIMITS.points[0]} always stay, at most ${EDITOR_MAX}). The line and the parabola follow while you drag. The points start as set II of Anscombe, which lies on a parabola: R² = ${EN.num(facts.anscombe[1].R2, 6)} while r² = ${EN.num(facts.anscombe[1].r2, 4)}. Try to make R² = r²: drag the points until they lie on a line, or put them all on two vertical lines.`,
      'From the keyboard, with the chart selected: the arrows move the chosen point, Page Up and Page Down choose another, + adds one in the middle, Delete removes it.',
    ],
    canvasLabel: 'Your points, to drag: arrows to move the chosen point, Page Up and Page Down to choose another, + to add one, Delete to remove it',
    point: (i, x, y) => `Point ${i + 1}: (${EN.plain(x)}, ${EN.plain(y)})`,
    textLabel: 'Or type or paste the points, one per line: x and y separated by a comma, a semicolon, a tab or a space (with a decimal comma use the semicolon or the space)',
    headerLabel: 'The first line holds the names of the columns',
    reset: 'Back to Anscombe II',
    use: 'Use them as the dataset of the page',
    inUse: 'They are the dataset of the page',
    errors: {
      empty: 'There are no points.',
      line: (n, text) => `Line ${n} ("${text}") does not hold two numbers.`,
      tooMany: `At most ${EN.int(LIMITS.points[1])} points.`,
      tooFew: `At least ${LIMITS.points[0]} points are needed.`,
      constant: 'One of the two columns has a single value: no regression exists.',
      editor: (n) => `The chart drags at most ${EDITOR_MAX} points: these (${EN.int(n)}) stay only in the text and in the computations.`,
    },
    summary: (q) => (q.identifiable ? `n = ${EN.int(q.n)}; line y = ${EN.sig(q.line.coef[0])} ${EN.signed(q.line.coef[1])} x, r² = ${EN.num(q.r2, 6)}; parabola y = ${EN.sig(q.coef.a)} ${EN.signed(q.coef.b)} x ${EN.signed(q.coef.c)} x², R² = ${EN.num(q.R2, 6)}; R² - r² = ${EN.num(q.gap, 6)}${q.df > 0 ? `, F test of c = 0: p = ${EN.p(q.pF, q.log10pF)}` : ''}.` : `n = ${EN.int(q.n)}; line r² = ${EN.num(q.r2, 4)}; x takes ${q.distinct} distinct values, so the parabola is not unique and R² = r².`),
  },
  problem: {
    paras: [
      'The least squares problem for the parabola: find a, b, c that make the sum of the squared vertical distances from the points smallest,',
    ],
    formulas: 'F(a, b, c) = Σ (y_i - a - b x_i - c x_i²)²',
    derivatives: 'F is a polynomial of degree 2 in (a, b, c). Its partial derivatives vanish at the minimum, which gives three linear equations, the normal equations, written with the sums of the powers of x:',
    formulasNormal: '∂F/∂a = 0:   a n      + b Σx    + c Σx²  = Σy\n∂F/∂b = 0:   a Σx     + b Σx²   + c Σx³  = Σxy\n∂F/∂c = 0:   a Σx²    + b Σx³   + c Σx⁴  = Σx²y\nin matrix form:  X\'X β = X\'y,   X = [1, x, x²],   β = (a, b, c)',
    hessian: 'The Hessian of F is 2 X\'X. It is positive definite exactly when x takes at least three distinct values: for any v = (v_0, v_1, v_2) ≠ 0, v\'X\'X v = Σ (v_0 + v_1 x_i + v_2 x_i²)², a sum of squares that vanishes only if the polynomial v_0 + v_1 x + v_2 x² is zero at every x_i, impossible for a nonzero polynomial of degree at most 2 with three distinct roots. Then the minimum exists, is unique, and is the solution of the normal equations. With two distinct values (Anscombe IV) X\'X is singular and infinitely many parabolas fit equally well.',
    square: 'The second way, as Homework #8 completed the squares: since the residuals e = y - Xβ* are orthogonal to the columns of X (that is what the normal equations say), for any β',
    formulasSquare: 'F(β) = |y - Xβ* - X(β - β*)|² = |e|² + (β - β*)\' X\'X (β - β*) = F(β*) + (β - β*)\' X\'X (β - β*)',
    squareAfter: 'and the second term is positive unless β = β*: β* is the unique minimum and F(β*) = SSE is its value. The level sets of F are ellipsoids around β*, as the ellipses of Homework #8 were for (a, b).',
    orthogonal: 'In a better basis the three equations separate. Replace 1, x, x² with the orthogonal polynomials of the data, p_0 = 1, p_1 = x - x̄ and p_2 = x² minus its projection on p_0 and p_1, so that Σ p_j(x_i) p_k(x_i) = 0 for j ≠ k. Writing the parabola as γ_0 p_0 + γ_1 p_1 + γ_2 p_2 the functional becomes a sum of separate squares, each coefficient minimised on its own: this is the completing of the squares of Homework #8 for any degree.',
    formulasOrthogonal: 'F = SSE + Σ_k |p_k|² (γ_k - α_k)²,   α_k = Σ y_i p_k(x_i) / Σ p_k(x_i)²\nα_0 = ȳ,   α_1 = Sxy / Sxx  (the slope of the line),   α_2 = what the parabola adds',
    tableTitle: (names) => `The two fits of ${names.y} on ${names.x}: coefficients, standard errors and t tests`,
    cols: { model: 'Model', term: 'Term', estimate: 'Estimate', se: 'Standard error', t: 't', p: 'p' },
    models: { line: 'Line', parabola: 'Parabola' },
    terms: { a: 'a (intercept)', b: 'b (x)', c: 'c (x²)' },
    result: (q) => (q.identifiable ? `The parabola ${q.coef.c > 0 ? 'opens upwards' : 'opens downwards'}${q.vertex !== null ? `, with its vertex at x = ${EN.sig(q.vertex, 4)}` : ''}; c is ${EN.sig(q.coef.c, 4)} ± ${EN.sig(q.parabola.se[2], 3)}, t = ${EN.num(q.tc, 2)}. The orthogonal coefficients: α_1 = ${EN.sig(q.orthogonal.alpha[1], 5)} (the slope of the line, ${EN.sig(q.line.coef[1], 5)}) and α_2 = ${EN.sig(q.orthogonal.alpha[2], 5)}.` : `x takes ${q.distinct} distinct values: X'X is singular and the parabola is not unique.`),
  },
  two: {
    paras: [
      'Homework #8 drew two lines, Y on X and X on Y, and showed that r² = byx · bxy. With parabolas there are again two problems: y = a + b x + c x², which minimises the vertical distances, and x = a\' + b\' y + c\' y², which minimises the horizontal ones. They are different curves, and unlike the lines they are not even the same kind of curve on the plane: the first is a parabola with a vertical axis, the second one with a horizontal axis.',
    ],
    formulas: 'y on x:  min Σ (y_i - a - b x_i - c x_i²)²    R²_(y|x) = corr(y, ŷ)²\nx on y:  min Σ (x_i - a\' - b\' y_i - c\' y_i²)²    R²_(x|y) = corr(x, x̂)²\nlines:   r²_(y|x) = r²_(x|y) = r² = byx · bxy',
    after: 'What changes: for the lines the coefficient of determination is the same in both directions, r², because r is symmetric in X and Y. For the parabolas it is not: R²_(y|x) measures how well a function of x predicts y, R²_(x|y) how well a function of y predicts x, and a relation can be a good function in one direction and a poor one in the other (a U shape is a function of x but not of y). The identity of the geometric mean does not carry over: the product of the two linear coefficients is neither of the two R².',
    chartTitle: (names) => `The two parabolas: ${names.y} on ${names.x} and ${names.x} on ${names.y}, with the two lines`,
    tableTitle: 'The two directions',
    cols: { direction: 'Direction', line: 'r² of the line', parabola: 'R² of the parabola', coef: 'Parabola' },
    rows: { yx: 'Y on X', xy: 'X on Y' },
    result: (two) => (two.yx.identifiable && two.xy.identifiable ? `The two lines have the same r² = ${EN.num(two.yx.r2, 4)}; the two parabolas have R² = ${EN.num(two.yx.R2, 4)} (y on x) and ${EN.num(two.xy.R2, 4)} (x on y). The product of the linear coefficients of the two parabolas is ${EN.num(two.yx.coef.b * two.xy.coef.b, 4)}: not r², not R².` : 'In one of the two directions the variable takes fewer than three distinct values: that parabola is not unique.'),
  },
  determination: {
    paras: [
      'The definitions of Homework #8 carry over unchanged. With an intercept in the model, SST = SSR + SSE: the total variation of y splits into the part the fit explains and the residual part. Proof: y - ȳ = (ŷ - ȳ) + e, and Σ (ŷ_i - ȳ) e_i = 0, because e is orthogonal to every column of X (the normal equations), so to ŷ, and to the constant column, so Σ e_i = 0. Then R² = SSR/SST = 1 - SSE/SST, the share of the variance explained by the parabola.',
      'The same orthogonality gives a second reading: Σ (y_i - ȳ)(ŷ_i - ȳ) = Σ (ŷ_i - ȳ)² = SSR, so the squared correlation between y and the fitted values is SSR²/(SST · SSR) = R². R² is a squared correlation, but between y and ŷ, not between y and x: the multiple correlation of y with (x, x²). Geometrically it is the squared cosine of the angle between the centred y and its projection on the plane spanned by the centred x and x².',
    ],
    formulas: 'SST = Σ (y_i - ȳ)²,   SSR = Σ (ŷ_i - ȳ)²,   SSE = Σ (y_i - ŷ_i)²\nSST = SSR + SSE   (needs the intercept)\nR² = SSR/SST = 1 - SSE/SST = corr(y, ŷ)²',
    differencesTitle: 'What changes from the line',
    differences: [
      'It is not the square of corr(X, Y). For the line ŷ = a + b x is a linear function of x, so corr(y, ŷ)² = corr(y, x)² = r². For the parabola ŷ is not a linear function of x, and R² = corr(y, ŷ)² differs from r².',
      'It is never smaller. The line is the parabola with c = 0, so the parabola minimises F over a larger set: SSE of the parabola ≤ SSE of the line, R² ≥ r². A model with more coefficients always explains at least as much, even when the extra coefficient is noise: this is why 2.6 needs the F test and the adjusted R².',
      'It is not symmetric in X and Y: 2.3.',
      'It is unchanged by changes of units of either variable (x → αx + β, y → γy + δ, α, γ ≠ 0), as r²: the plane spanned by 1, x and x² does not change.',
      'It measures the fit of a family of curves, not the strength of a relation. Y = X² on -3, ..., 3 has r = 0 and R² = 1: a perfect relation that the line does not see at all.',
      'Without the intercept the decomposition fails, and the R² that some programs print (Σ ŷ²/Σ y², uncentred) is another number, not comparable with r².',
    ],
    chartTitle: (names) => `The residuals of the line and of the parabola against ${names.x}`,
    chartNote: 'If the residuals of the line follow a curve, the line has missed a curvature that the parabola takes away: the residuals of the parabola should look like noise around 0.',
    tableTitle: 'The decomposition of the variance, line and parabola',
    cols: { part: 'Part', line: 'Line', parabola: 'Parabola' },
    rows: { sst: 'SST, total', ssr: 'SSR, explained', sse: 'SSE, residual', R2: 'SSR/SST', oneMinus: '1 - SSE/SST', corr: 'corr(y, ŷ)²', adj: 'Adjusted R²' },
    result: (q, facts) => `${q.identifiable ? `Here r² = ${EN.num(q.r2, 6)} and R² = ${EN.num(q.R2, 6)}; corr(y, ŷ)² = ${EN.num(q.fitCorr2, 6)} for the parabola.` : 'Here the parabola is not unique, and R² = r².'} On Y = X², x = -3, ..., 3: r² = ${EN.num(facts.square.r2, 4)}, R² = ${EN.num(facts.square.R2, 4)}.`,
  },
  equality: {
    theorem: 'Theorem. When x takes at least three distinct values, R² of the parabola equals r² of the line exactly when the coefficient c of the parabola is 0, that is, when the residuals of the line are uncorrelated with x². In general',
    formulas: 'R² = r² + (1 - r²) ρ²,   ρ = corr(e, w) = the partial correlation of y and x² given x\n  e = the residuals of y on (1, x),   w = the residuals of x² on (1, x)\nR² = r²   <=>   ρ = 0   <=>   ĉ = 0   <=>   Σ e_i x_i² = 0',
    proof: [
      'Proof. The parabola projects y on the plane of 1, x and x², the line on the plane of 1 and x. Split the larger one into the smaller plus the direction w, the part of x² orthogonal to 1 and x (the orthogonal polynomial p_2 of 2.2). The projection on the larger is the projection on the smaller plus the projection on w, so SSE_parabola = SSE_line - (e · w)²/|w|², because e is what is left of y after the line, and its part along w is what the parabola removes in addition.',
      'Dividing by SST: R² - r² = (e · w)²/(|w|² SST) = (1 - r²) (e · w)²/(|e|² |w|²) = (1 - r²) ρ², since |e|² = SSE_line = (1 - r²) SST. So R² - r² ≥ 0, with equality exactly when e · w = 0. And ĉ is the coefficient of w in the projection, (e · w)/|w|², so ĉ = 0 is the same condition. Since e is orthogonal to 1 and x, e · w = e · x² = Σ e_i x_i².',
    ],
    casesTitle: 'When it happens',
    cases: [
      'The points lie on a line: e = 0, ρ = 0, R² = r² = 1.',
      'x takes only two distinct values (Anscombe IV): on the data x² is a linear function of x, w = 0, the parabola is the line and is not even unique.',
      'The residuals of the line happen to be orthogonal to x²: a coincidence of the sample, or a construction (the button of the next box takes the part of y along w away, and R² = r² comes out exact).',
      'Never by chance with real data: if the true relation is a line plus noise, ĉ is a continuous random variable, and it is 0 with probability 0. R² exceeds r² by a little, (1 - r²)/(n - 2) on average under the null hypothesis, and the F test of 2.6 tells whether the excess is more than that.',
      'With x symmetric around its mean, Σ (x_i - x̄)³ = 0: (x - x̄)² is already orthogonal to x - x̄, w is simply (x - x̄)² minus its mean, and the parabola written in powers of x - x̄ has exactly the slope of the line. Then R² = r² means Σ e_i (x_i - x̄)² = 0: the residuals of the line show no curvature at all. This is the case where the line is blindest to a curvature, because a symmetric U adds nothing to the slope.',
      'Another reading: R² is the largest squared correlation between y and any combination b x + c x², reached by the parabola; r² is the value for c = 0. They coincide when c = 0 is already the best.',
    ],
    tableTitle: 'The theorem on every dataset of the page',
    cols: { dataset: 'Dataset', n: 'n', r2: 'r²', R2: 'R²', gap: 'R² - r²', partial: 'ρ', p: 'F test p', exact: 'Exact' },
    tableNote: (label) => `ρ: the partial correlation of y and x² given x; F test p: of c = 0 (2.6); exact: the two identities corr(y, ŷ)² = R² and R² = r² + (1 - r²)ρ², checked in exact arithmetic. The dataset chosen is ${label}.`,
    singular: 'X\'X singular',
    result: (rows) => `On ${rows.length} datasets the identity R² = r² + (1 - r²)ρ² holds in exact arithmetic on ${rows.filter((r) => r.decomposition).length} (the others: ${rows.filter((r) => r.decomposition === null).length} with X'X singular, where R² = r² by the second case). The gap R² - r² ranges from ${EN.sig(Math.min(...rows.map((r) => r.gap ?? 0)), 2)} to ${EN.num(Math.max(...rows.map((r) => r.gap ?? 0)), 3)}.`,
  },
  tryEquality: {
    intro: [
      `A simulated parabola, y = 1 + x/2 + c x² + σ Z, to see the theorem at work. With the x symmetric around 0 and c = 0 the line is the right model and R² exceeds r² only by noise. Move c away from 0: R² grows, r² does not, because the line cannot see a symmetric curvature. Then move the x to the right: on [${SHIFTS[SHIFTS.length - 1] - 1}, ${SHIFTS[SHIFTS.length - 1] + 1}] x² is almost a linear function of x, so the line catches most of the curvature and r² comes back close to R².`,
      'The button takes away from y its part along w (the orthogonal polynomial p_2): what is left has ĉ = 0, and R² = r². The comparison is done also in exact arithmetic: the difference is as small as the rounding of the data allows, of the order of the last digit.',
    ],
    cLabel: (v) => `Curvature c: ${EN.num(v, 1)}`,
    sigmaLabel: (v) => `Noise σ: ${EN.num(v, 2)}`,
    shiftLabel: (v) => `x uniform on [${EN.num(v - 1, 2)}, ${EN.num(v + 1, 2)}]`,
    nLabel: (v) => `Points: ${EN.int(v)}`,
    flatOn: 'Give back the part along p_2',
    flatOff: 'Take away the part along p_2',
    scatterTitle: (flat) => (flat ? 'The sample without its part along p_2: line and parabola coincide' : 'The sample, with the line and the parabola of least squares'),
    curveTitle: 'R² and r² as the curvature c goes from -2 to 2, the other settings as chosen',
    readout: (q, e) => (q.identifiable ? `r² = ${EN.num(q.r2, 6)}, R² = ${EN.num(q.R2, 6)}, R² - r² = ${EN.sig(q.gap, 3)}; partial correlation ρ = ${EN.num(q.partial, 4)}; ĉ = ${EN.sig(q.coef.c, 4)}, F test of c = 0: p = ${EN.p(q.pF, q.log10pF)}.${e && e.ok ? ` Exact arithmetic: R² - r² = ${EN.sig(e.gapDouble, 3)}.` : ''}` : 'The parabola is not unique.'),
  },
  inference: {
    paras: [
      'Is the parabola better than the line, or does R² grow only because there is one more coefficient? The two models are nested (the line is the parabola with c = 0), and the question is the test of H0: c = 0 in y = a + b x + c x² + ε with ε normal, independent, of constant variance. The reduction of the residual sum of squares, divided by the residual variance of the larger model, has Fisher\'s F law with 1 and n - 3 degrees of freedom; with one coefficient it is the square of the t statistic of ĉ.',
      'The adjusted R² (Ezekiel, 1930) corrects R² for the degrees of freedom: it divides SSE and SST by n - p - 1 and n - 1 instead of n, so it grows only when the new coefficient reduces SSE by more than its share. Higher degrees continue the same story: R² never decreases with the degree, and with n distinct x a polynomial of degree n - 1 passes through every point, R² = 1 and nothing explained. The F test of each degree against the previous one, the adjusted R² and the criteria of Akaike and Schwarz are the brakes.',
    ],
    formulas: 'F = (SSE_line - SSE_parabola) / (SSE_parabola / (n - 3))  ~  F(1, n - 3)  under H0: c = 0\nF = t²,  t = ĉ / SE(ĉ)\nadjusted R² = 1 - (1 - R²) (n - 1)/(n - p - 1),   p = number of regressors (2 for the parabola)\nAIC = n ln(SSE/n) + 2(p + 1),   BIC = n ln(SSE/n) + (p + 1) ln n',
    degreesTitle: (names) => `R² and adjusted R² of the polynomials of ${names.y} on ${names.x}, by degree`,
    fitTitle: (d) => `The polynomials of least squares, from degree 1 to degree ${d}`,
    fitNote: 'The player goes through the degrees one at a time: the step is the degree.',
    tableTitle: 'Every degree',
    cols: { degree: 'Degree', r2: 'R²', adj: 'Adjusted R²', s: 'Residual standard deviation', F: 'F against degree - 1', p: 'p', aic: 'AIC', bic: 'BIC' },
    result: (q, rows) => {
      const best = rows.reduce((a, r) => (Number.isFinite(r.adjR2) && r.adjR2 > a.adjR2 ? r : a), rows[0]);
      const bic = rows.reduce((a, r) => (r.bic < a.bic ? r : a), rows[0]);
      return `${q.identifiable && q.df > 0 ? `For the parabola: F = ${EN.num(q.F, 3)} on 1 and ${EN.int(q.df)} degrees of freedom, p = ${EN.p(q.pF, q.log10pF)} (${q.pF < SIGNIFICANCE ? 'c = 0 rejected at 5%: the curvature is real' : 'c = 0 not rejected: the curvature is within the noise'}); adjusted R² ${EN.num(q.adjLine, 4)} for the line and ${EN.num(q.adjParabola, 4)} for the parabola. ` : ''}Over the degrees from 1 to ${rows[rows.length - 1].degree}, R² goes from ${EN.num(rows[0].r2, 4)} to ${EN.num(rows[rows.length - 1].r2, 4)}; the adjusted R² is largest at degree ${best.degree}, BIC is smallest at degree ${bic.degree}.`;
    },
  },
  numerics: {
    paras: [
      'On paper the normal equations are the solution. On a computer they are a trap: X\'X holds sums up to x⁴, and its condition number, the ratio of its largest to its smallest eigenvalue, is the square of that of X. The relative error of a solution computed in floating point can be as large as the condition number times the unit roundoff of doubles, about 1.1 × 10^-16: about log10 κ of the 16 digits can be lost. When the x lie far from 0 the columns 1, x and x² are almost parallel, the condition number explodes, and beyond 10^16 the bound promises no correct digit at all.',
      'The remedies are three, and the page uses them all. Centre and scale x before building the columns (u = (x - x̄)/s), which removes the near parallelism. Never form X\'X: solve the least squares problem with the QR factorisation of X, by Householder\'s reflections (Golub, 1965), whose error depends on the condition number of X, not of its square. Or use the orthogonal polynomials of 2.2 (Forsythe, 1957), for which the matrix is diagonal. Then check the result without rounding: the data are decimal numbers, so fractions of integers, and the normal equations can be solved exactly with integers of any length.',
    ],
    formulas: 'κ(X\'X) = κ(X)²,   relative error up to about κ · u,   u = 2^-53 ≈ 1.1 × 10^-16\nX = QR (Householder):  min |y - Xβ|² = min |Q\'y - Rβ|²  =>  Rβ = (Q\'y)_(1..3)\nexact:  β = adj(M) v / det M,   M = X\'X,  v = X\'y  (integers, after scaling)',
    tableTitle: 'Anscombe II with an offset added to x: the correct digits of R² of the parabola, by three methods',
    cols: { offset: 'Offset', kappaRaw: 'κ(X\'X)', normal: 'Normal equations', rawQr: 'QR', centred: 'QR, x centred' },
    tableNote: (exact, kappa) => `The correct digits are -log10 of the relative error from the exact value, R² = ${exact}..., the same for every offset; 16 means the nearest double. The first two columns use x as given; with x centred and scaled κ(X'X) is ${EN.num(kappa, 2)} at every offset.`,
    singularValue: 'singular',
    after: (rows, r2, maxUlps) => `With x as given, the normal equations lose the curvature: at an offset of ${EN.power(rows[2].offset)} R² is already ${EN.exact(rows[2].normal)} instead of ${EN.num(rows[2].exact, 12)}, at ${EN.power(rows[3].offset)} it falls to ${EN.num(rows[3].normal, 6)}, the r² of the line (${EN.num(r2, 6)}): the curvature has been lost in the rounding. QR on the raw x holds longer, but at ${EN.power(rows[4].offset)} the column x² is lost in the rounding of x and the problem looks singular. QR on the centred and scaled x ${maxUlps === 0 ? 'gives the double nearest to the exact value' : `stays within ${EN.int(maxUlps)} units in the last place of the exact value`} at every offset: the condition number of the centred problem does not depend on the offset at all.`,
    exactTitle: 'The dataset chosen, in exact arithmetic',
    exact: (e, q, ulps) => (e.ok ? `R² = ${e.R2text}... and r² = ${e.r2text}... (fractions of ${e.digits.num} digits over ${e.digits.den}); corr(y, ŷ)² = R² exactly: ${e.fitEqual ? 'yes' : 'no'}; R² = r² + (1 - r²)ρ² exactly: ${e.decompositionEqual ? 'yes' : 'no'}; the R² of the page (QR in floating point) is ${ulps === 0 ? 'the double nearest to the exact value' : `${EN.int(ulps)} units in the last place from it`}.` : e.reason === 'singular' ? `X'X is singular (det = 0): x takes fewer than three distinct values. r² = ${e.r2text}... exactly, and R² = r².` : 'One of the columns is constant: no regression.'),
    note: 'The exact values come from the decimal digits of the data as the program holds them (8.04 is 804/100, not the binary number nearest to it), so they are the exact answers for those data. The logarithms of NSL-KDD are computed by the browser, and Math.log10 may round the last binary digit differently from one engine to another: on those data the last exact digits can change from one browser to another, while the checks, which compare each result with the exact one on the same data, do not.',
  },
  checks: {
    intro: 'Every number of the page is checked against an independent reference: the laboratory against a Python reading of the original conn.log files; the generator, the paths, the repetitions, the streams of 1.6, the samples of 1.9 and the simulated parabola against an independent port in Python of the same algorithms; the identities of 1.B against Python\'s exact fractions (Lagrange and Cauchy-Binet), the products, the norms, the power means, the detector and the attack against NumPy, the law of r against SciPy\'s Beta law and Young against mpmath; the laws against SciPy 1.17.1 and mpmath (Kolmogorov\'s exact law also against Durbin\'s matrix computed again at 40 digits, where SciPy uses an approximation above 140 observations); the tests against SciPy\'s kstest and the formulas written again in NumPy; the parabolas against the normal equations solved on Python\'s exact fractions and NumPy\'s polyfit; the normal equations of 2.7 against the same operations in Python and the condition numbers against numpy.linalg.cond.',
    summary: (ok, total) => `${ok} of ${total} checks passed`,
    details: (n) => `The ${n} checks, one by one`,
    cols: { check: 'Check', expected: 'Expected', actual: 'Obtained', result: 'Result' },
    groups: { data: 'The data', process: 'The process and its simulations', laws: 'The laws', tests: 'The tests', inequalities: 'The inequalities (1.B)', regression: 'The parabola', exact: 'Exact arithmetic', numerics: 'The methods of computation', generator: 'The generator' },
    ok: 'passed',
    failed: 'failed',
  },
  tests: {
    intro: 'Every test of the page in one table, at the level 5%. The last column says what to expect: "accept" when the hypothesis is true by construction (a rejection is then an error of the first kind, which happens 1 time in 20), "reject" when it is false by construction, "depends" for real data or the reader\'s choices.',
    cols: { subject: 'What', hypothesis: 'Null hypothesis', statistic: 'Statistic', p: 'p-value', verdict: 'At 5%', expected: 'Expected' },
    verdicts: { reject: 'rejected', accept: 'not rejected' },
    expected: { accept: 'accept', reject: 'reject', depends: 'depends' },
    rows: {
      gapsKs: { subject: 'Gaps of the path (1.3)', hypothesis: 'X_i ~ Exp(λ)' },
      gapsLb: { subject: 'Gaps of the path (1.3)', hypothesis: 'no autocorrelation up to lag 10' },
      uniform: { subject: 'Arrivals of the path given N(T) (1.5)', hypothesis: 'T_i/T uniform on (0, 1)' },
      order: (k) => ({ subject: `T_${k} in the repetitions (1.4)`, hypothesis: `T_${k} ~ Gamma(${k}, λ)` }),
      bonferroni: (n) => ({ subject: `All ${n} orders together (1.4)`, hypothesis: 'every T_k ~ Gamma(k, λ) (Bonferroni)' }),
      counts: { subject: 'N(T) in the repetitions (1.5)', hypothesis: 'N(T) ~ Poisson(λT)' },
      dispersion: { subject: 'N(T) in the repetitions (1.5)', hypothesis: 'variance = mean (index of dispersion)' },
      merged: { subject: 'Sum of two streams (1.6)', hypothesis: 'gaps ~ Exp(λ_1 + λ_2)' },
      share: { subject: 'Sum of two streams (1.6)', hypothesis: 'each arrival an attack with probability λ_2/(λ_1 + λ_2)' },
      first: { subject: 'First arrivals, repetitions (1.6)', hypothesis: 'P(first is an attack) = λ_2/(λ_1 + λ_2)' },
      randomCorr: { subject: 'Random thinning, repetitions (1.6)', hypothesis: 'kept and left counts uncorrelated' },
      regularCorr: { subject: 'One every n, repetitions (1.6)', hypothesis: 'kept and left counts uncorrelated' },
      randomThin: { subject: 'Random thinning (1.6)', hypothesis: 'kept gaps ~ Exp(pλ)' },
      regularThin: { subject: 'One every n (1.6)', hypothesis: 'kept gaps ~ Exp(pλ)' },
      lab: (name) => ({ subject: `${name} (1.7)`, hypothesis: 'gaps exponential, rate estimated (Lilliefors)' }),
      rLaw: (n) => ({ subject: `r of ${n} independent pairs, repetitions (1.9)`, hypothesis: 'r follows the exact law (Fisher, 1915)' }),
      chosenF: (label) => ({ subject: `${label} (2.6)`, hypothesis: 'c = 0: the parabola adds nothing to the line' }),
      F: (name) => ({ subject: `${name} (2.5)`, hypothesis: 'c = 0' }),
    },
    statistic: { D: 'D', Q: 'Q', X2: 'χ²', Dd: 'D', z: 'z', r: 'r', F: 'F', pmin: 'min p' },
    pending: 'The rows of the laboratory arrive when Lilliefors\' p-values are simulated.',
  },
  history: {
    intro: "The assignment meets three lines of history: the law of rare events, which became the model of arrivals and of the traffic of networks; the inequalities of Cauchy-Schwarz and Hölder, born for sums and integrals and become the geometry of the spaces of functions; the least squares, which from a line became any polynomial.",
    items: [
      { year: '1773', title: 'Lagrange: an identity on pyramids', text: 'Studying triangular pyramids, Lagrange writes the identity (a² + b² + c²)(x² + y² + z²) - (ax + by + cz)² = (ay - bx)² + (bz - cy)² + (cx - az)²: the third proof of 1.8, in three dimensions.' },
      { year: '1805-1809', title: 'Legendre and Gauss: least squares', text: 'Legendre publishes the method of least squares in 1805 to fit the orbits of comets; Gauss justifies it in 1809 with the normal law of the errors. The normal equations are theirs.' },
      { year: '1812', title: 'Binet and Cauchy: the product of determinants', text: 'On 30 November 1812 Binet and Cauchy present to the Institut de France, each on his own, the theorem on the determinant of a product of matrices: the Cauchy-Binet formula, which in 1.9 writes 1 - r² as a sum of areas of triangles.' },
      { year: '1815', title: 'Gergonne: polynomials and their design', text: 'Gergonne studies least squares with polynomials and how to choose the points where to measure: the first paper on the design of experiments for polynomial regression.' },
      { year: '1821', title: 'Cauchy: the inequality for sums', text: 'In Note II of his "Cours d\'analyse" Cauchy proves |Σ a_i b_i| ≤ √(Σ a_i²) √(Σ b_i²) for finite sums, with Lagrange\'s identity.' },
      { year: '1837', title: 'Poisson: the law of rare events', text: 'In his "Recherches sur la probabilité des jugements" Poisson obtains the law that bears his name as the limit of the binomial with many trials and a small probability: the limit of "Try it: building the process".' },
      { year: '1859', title: 'Bunyakovsky: the integrals', text: 'Bunyakovsky proves the form for integrals, (∫ f g)² ≤ ∫ f² ∫ g², in a memoir of the Academy of Sciences of Saint Petersburg: in Russia and elsewhere the inequality bears his name too.' },
      { year: '1885-1888', title: 'Schwarz: the discriminant', text: 'In a paper on surfaces of least area, written for the seventieth birthday of Weierstrass and printed in the acts of the Finnish Society of Sciences, Schwarz finds the form for double integrals again, with the proof of the discriminant, the first of 1.8.' },
      { year: '1888-1889', title: 'Rogers and Hölder', text: 'Rogers publishes the inequality with conjugate exponents in 1888, in the Messenger of Mathematics; Hölder finds it again a year later in the Göttinger Nachrichten, from an inequality for convex functions that anticipates Jensen\'s, and cites Rogers. The name that stayed is Hölder\'s.' },
      { year: '1896', title: 'Minkowski: the geometry of numbers', text: 'In the "Geometrie der Zahlen" Minkowski studies convex bodies and the distances they define; the triangle inequality of ‖·‖_p, which makes it a norm, bears his name.' },
      { year: '1898', title: 'Bortkiewicz: the horse kicks', text: 'Bortkiewicz fits the deaths by horse kicks in the corps of the Prussian army over twenty years with the Poisson law: the "law of small numbers", the first data that follow it.' },
      { year: '1900', title: 'Pearson: the χ² test', text: 'Karl Pearson introduces the χ² test of goodness of fit, used here on the counts N(T).' },
      { year: '1901', title: 'Lyapunov: the moments', text: 'In his proof of the central limit theorem Lyapunov uses the inequality between moments, (E|X|^p)^(1/p) ≤ (E|X|^r)^(1/r) for p < r: the power means of 1.10.' },
      { year: '1903-1909', title: 'Lundberg and Erlang: the process in time', text: 'Lundberg models the claims of an insurer as a Poisson process in time (1903); Erlang, an engineer of the Copenhagen Telephone Company, the calls reaching an exchange (1909). The Gamma law of the arrival times with whole shape is named after him.' },
      { year: '1908', title: 'Student: the law of r guessed', text: 'In "The probable error of a correlation coefficient" Student studies r in small samples, also drawing them by hand from real data, and guesses its density when the true correlation is zero, proportional to (1 - r²)^((n - 4)/2): the one of 1.9.' },
      { year: '1910', title: 'Rutherford and Geiger: the α particles', text: 'The counts of the α particles emitted by polonium in intervals of 7.5 seconds follow the Poisson law: physics finds the process in nature.' },
      { year: '1910', title: 'Riesz: the L^p spaces', text: 'Riesz introduces the spaces of the functions with |f|^p integrable, writes Hölder with 1/p + 1/q = 1 and shows that the continuous linear functionals on L^p are represented by the functions of L^q: the duality that in 1.10 finds the worst attack.' },
      { year: '1912', title: 'W. H. Young: the inequality of products', text: 'In a note to the Royal Society on Fourier series William Henry Young proves a b ≤ ∫_0^a φ + ∫_0^b φ^(-1) for an increasing function φ: with φ(t) = t^(p-1) it is the Young inequality of 1.10, with the areas of "Try it: Young and the ℓ^p balls".' },
      { year: '1915', title: 'Fisher: the exact law of r', text: 'With a geometric argument in the space of n dimensions Fisher obtains the law of r for every true correlation ρ; with ρ = 0 it is the one Student guessed, put to the test in 1.9.' },
      { year: '1921-1930', title: 'Wright and Ezekiel: R² and its correction', text: 'Sewall Wright calls the square of the correlation the "coefficient of determination" (1921); Ezekiel (1930) introduces the adjustment for the degrees of freedom that bears his name.' },
      { year: '1925-1934', title: 'Fisher and Snedecor: the F law', text: 'Fisher\'s analysis of variance compares the reductions of the sum of squares; Snedecor tabulates the law and calls it F after Fisher (1934). The test of c = 0 is one of its simplest cases.' },
      { year: '1933', title: 'Kolmogorov and Smirnov', text: 'Kolmogorov finds the limit law of the largest distance between the empirical and the true distribution function; Smirnov (1939) extends it. Durbin (1973) gives the exact law for every n, computed here as Marsaglia, Tsang and Wang wrote it (2003).' },
      { year: '1943-1955', title: 'Palm and Khintchine: superposition', text: 'Palm (1943) and Khintchine (1955) prove that the superposition of many independent sparse streams tends to a Poisson process: why the merged traffic of 1.7 gets closer to it.' },
      { year: '1957-1965', title: 'Forsythe and Golub: computing it right', text: 'Forsythe fits polynomials with orthogonal polynomials generated by a recurrence (1957); Golub solves least squares with Householder\'s QR (1965). The normal equations stop being the way to compute.' },
      { year: '1967-1969', title: 'Lilliefors: estimated parameters', text: 'Lilliefors shows that the KS test with parameters estimated from the data needs its own law, and tabulates it by simulation, for the normal law (1967) and for the exponential (1969): the p-values of 1.7.' },
      { year: '1995', title: 'Paxson and Floyd: the failure of Poisson modelling', text: '"Wide area traffic: the failure of Poisson modeling": the arrivals of user sessions are close to Poisson, the connections and packets inside them come in bursts at many time scales. Since then a test of the gaps is a test of the nature of the traffic.' },
      { year: '2015', title: 'Goodfellow, Shlens and Szegedy: adversarial examples', text: '"Explaining and harnessing adversarial examples": the fragility of neural networks to small changes of the input is explained by their nearly linear behaviour, and the move -ε sign(w), the "fast gradient sign method", is the case p = ∞ of Hölder\'s duality.' },
    ],
    after: 'In security the Poisson process is the null hypothesis of every detector of rates: an alarm on the number of failed logins, a threshold on the connections per second, a test of the regularity of a scanner. The parabola is the first step beyond the line in modelling a relation between two measures of the traffic: what it adds can be tested, and its R² read for what it is. And Hölder\'s duality measures attacks: how far an adversary with a budget ε in a norm can move the score of a linear model is ε times the dual norm of the weights, and for a linear model being robust means keeping that norm small.',
  },
  conclusion: {
    paras: (f) => [
      `Exercise 1. The Poisson process was simulated in three ways that follow its three definitions, and their counts and gaps cannot be told apart (the χ² of their counts gives p = ${listOf(f.methods.map((m) => EN.p(m.fit.p, m.fit.log10p)), 'and')}). In the path of the page the ${EN.int(f.path.n)} gaps have mean ${EN.num(f.path.mean, 4)} against 1/λ = ${EN.num(1 / f.lambda, 4)} and coefficient of variation ${EN.num(f.path.cv, 3)}; the KS test against Exp(λ) gives p = ${EN.p(f.path.ks.p, f.path.ks.log10p)}. The arrival times of ${EN.int(f.R)} repetitions follow Gamma(k, λ) for every k (Bonferroni p = ${EN.p(f.bonferroni)}), the counts follow Poisson(λT) with index of dispersion ${EN.num(f.dispersion, 3)}. Each theoretical law was proved: the gaps from the independence of the increments, the arrival times in three ways, the counts by duality, the uniform arrivals from the joint density.`,
      `Superposition and thinning keep the process Poisson, provided that the thinning is random: one packet every ${EN.int(f.every)} gives gaps with coefficient of variation ${EN.num(f.cvRegular, 3)} and counts correlated ${EN.num(f.corrRegular, 3)}. The real arrivals of the laboratory are not Poisson, for reasons that can be read in the data: the benign hosts by their pauses and timeouts (coefficient of variation up to ${EN.num(f.lab.cvMax, 2)}), the scanner by its bursts with -T4 (${EN.num(f.lab.t4.cv, 2)}) and by its clock with -T1 (${EN.num(f.lab.t1.cv, 2)}). Merged, the twenty hosts come close to Poisson while all are active (${EN.num(f.lab.active.cv, 3)}), as Palm and Khintchine predict, and move away from it when they end one after another. A test of the gaps tells a stealthy scanner from random traffic of the same rate.`,
      `Exercise 1.B. The Cauchy-Schwarz inequality was proved in three ways, with the case of equality: the discriminant of ‖x - t y‖², the orthogonal projection and Lagrange's identity. On the centred vectors it says that r is the cosine of an angle, so it lies in [-1, 1] and it is ±1 only for aligned points; with the Cauchy-Binet identity, 1 - r² is the sum of the squares of the areas of the triangles of the points divided by n S_xx S_yy, checked in exact arithmetic on the four sets of Anscombe. The exact law of r for independent pairs, uniform for n = 4, stands the KS test (${EN.int(f.rLaw.R)} repetitions, p = ${EN.p(f.rLaw.ks.p, f.rLaw.ks.log10p)}). Hölder's inequality was proved through Young's, with the dual vector of the case of equality, Minkowski, Lyapunov and the comparison of the norms. The duality gives the worst attack on a linear detector${f.inequality ? `: with the fourteen columns of NSL-KDD and ε = 0.5 standard deviations the move in the ∞ norm lets ${EN.pct(f.inequality.full[0].half)} of the detected attacks through, the one in the 2 norm ${EN.pct(f.inequality.full[1].half)}` : ''}.`,
      `Exercise 2. On ${f.label}, the line explains r² = ${EN.num(f.r2, 4)} of the variance, the parabola R² = ${EN.num(f.R2, 4)}${f.pF !== null ? `, and the F test of c = 0 gives p = ${EN.p(f.pF, f.log10pF)}` : ''}. R² of the parabola is a squared correlation, but between y and the fitted values, not between y and x: it is never smaller than r², it is not symmetric in X and Y, and it equals r² exactly when the residuals of the line are uncorrelated with x², by the identity R² = r² + (1 - r²)ρ², checked in exact arithmetic on every dataset of the page. Computed through the normal equations it loses its digits as soon as x moves away from 0; QR on the centred x keeps all of them.`,
      `All ${f.checks} checks agree with SciPy, mpmath, NumPy, Python's exact fractions and an independent port of the generator.`,
    ],
  },
  legends: {
    path: 'N(t), the count',
    arrivals: 'arrivals',
    mean: 'λt, the mean',
    gapsBars: 'gaps (density)',
    expDensity: 'Exp(λ) density',
    ecdf: 'empirical distribution function',
    ks: 'KS distance D',
    quantiles: 'gaps against quantiles',
    diagonal: 'diagonal y = x',
    memoryShift: (f, lambda, F) => (f === 0 ? 's = 0' : `s = ${F.plain(f)}/λ = ${F.sig(f / lambda, 3)} s`),
    memoryTheory: 'e^(-λt)',
    orderBars: (k) => `T_${k} (density)`,
    gammaDensity: (k) => `Gamma(${k}, λ) density`,
    normalApprox: 'normal law, same mean and variance',
    countBars: 'counts (share)',
    poissonPmf: 'Poisson probabilities',
    windowBars: 'windows (share)',
    gridBars: 'counts of the grid (share)',
    binomialPmf: 'binomial probabilities',
    tv: 'total variation of the count',
    barbourHall: 'Barbour-Hall bound',
    gapDistance: 'KS distance of the gaps',
    benign: 'benign traffic',
    attack: 'attack',
    merged: 'sum',
    randomThin: 'random thinning',
    regularThin: 'one every n',
    labBars: 'real gaps (density)',
    labExp: 'exponential, same mean',
    labRate: 'arrivals per second',
    labMeanRate: 'mean rate',
    points: 'points',
    line: 'line of least squares',
    parabola: 'parabola of least squares',
    centre: 'centre (x̄, ȳ)',
    parabolaYx: 'parabola y on x',
    parabolaXy: 'parabola x on y',
    lineYx: 'line y on x',
    lineXy: 'line x on y',
    residualsLine: 'residuals of the line',
    residualsParabola: 'residuals of the parabola',
    zero: 'zero',
    R2: 'R² of the parabola',
    r2: 'r² of the line',
    adjR2: 'adjusted R²',
    polynomial: 'polynomial of least squares',
    vectorX: 'vector x',
    vectorY: 'vector y',
    projection: 'projection t* y',
    residualZ: 'z = x - t* y, orthogonal to y',
    span: 'line of y',
    parallelogram: 'parallelogram of x and y',
    angle: 'angle θ',
    qCurve: 'q(t) = ‖x - t y‖²',
    qMinimum: 'minimum ‖z‖² at t*',
    qStart: 'q(0) = ‖x‖²',
    rBars: (n) => `r of ${n} pairs (density)`,
    rDensity: (n) => `exact density of r, n = ${n}`,
    rNormal: (n) => `normal N(0, 1/${n - 1})`,
    triangles: 'triangles',
    largest: 'largest triangle',
    meanColumn: (c) => (['duration', 'src_bytes', 'dst_bytes'].includes(c) ? `log10(1 + ${c})` : c),
    holderPair: 'bytes sent and received (log)',
    holderPartner: 'x and the partner |x|^(p0 - 1)',
    holderBound: "Hölder's bound 1",
    youngCurve: 'curve s = t^(p-1)',
    youngLeft: 'a^p/p, under the curve',
    youngRight: 'b^q/q, left of the curve',
    youngRectangle: 'rectangle a b',
    ballP: 'unit sphere of ℓ^p',
    ballQ: 'unit sphere of ℓ^q',
    dual: 'dual y* and line y*·z = 1',
    normalRecords: 'normal connections',
    attackRecords: 'attacks',
    boundary: 'threshold s(z) = 0',
    strip: 'alarms undone by a move of size ε',
    ball: 'ℓ^p ball of radius ε',
    move: 'worst move δ*',
    evasionPair: (p) => `p = ${p === Infinity ? '∞' : p}, 2 columns`,
    evasionFull: (p) => `p = ${p === Infinity ? '∞' : p}, 14 columns`,
  },
  tips: {
    arrival: (i, t, gap) => `Arrival ${EN.int(i)} at t = ${EN.num(t, 3)} s, ${EN.num(gap, 3)} s after the one before`,
    bar: (from, to, count, share) => `From ${EN.sig(from, 3)} to ${EN.sig(to, 3)}: ${EN.int(count)} values (${EN.pct(share)})`,
    count: (k, count, total, expected) => `N = ${EN.int(k)}: ${EN.int(count)} times out of ${EN.int(total)} (${EN.pct(total ? count / total : 0)}); expected ${EN.pct(expected)}`,
    ecdf: (x, Fn, F) => `x = ${EN.sig(x, 4)}: empirical ${EN.num(Fn, 4)}, theoretical ${EN.num(F, 4)}, difference ${EN.num(Fn - F, 4)}`,
    qq: (i, q, x) => `Value ${EN.int(i)}: theoretical quantile ${EN.sig(q, 4)}, gap ${EN.sig(x, 4)}`,
    memoryPart: (f, v) => `${f === 0 ? 's = 0' : `s = ${EN.plain(f)}/λ`}: ${EN.num(v, 3)}`,
    memory: (t, parts, theory) => `t = ${EN.sig(t, 3)} s: ${parts.join('; ')}${theory !== null ? `; e^(-λt) = ${EN.num(theory, 3)}` : ''}`,
    distances: (p, n, tv, bound, gap) => `p = ${EN.plain(p)} (${EN.int(n)} steps)${tv !== null ? `: total variation ${EN.sig(tv, 3)}` : ''}${bound !== null ? `, bound ${EN.sig(bound, 3)}` : ''}${gap !== null ? `, gaps ${EN.sig(gap, 3)}` : ''}`,
    merged: (i, t, attack) => `Arrival ${EN.int(i)} of the sum at t = ${EN.num(t, 3)} s: ${attack ? 'an attack' : 'benign'}`,
    thin: (random, kept, rest, w) => `${random ? 'Random thinning' : 'One every n'}: ${EN.int(kept)} kept and ${EN.int(rest)} left${w > 1 ? ` (${EN.int(w)} repetitions)` : ''}`,
    labRate: (from, to, count, rate, mean) => `From ${EN.sig(from, 4)} to ${EN.sig(to, 4)} s: ${EN.int(count)} arrivals, ${EN.sig(rate, 3)} per second against a mean of ${EN.sig(mean, 3)}`,
    centre: (x, y) => `Centre (${EN.sig(x, 5)}, ${EN.sig(y, 5)})`,
    point: (names, x, y, w, line, parabola) => `${names.x} = ${EN.sig(x, 5)}, ${names.y} = ${EN.sig(y, 5)}${w > 1 ? ` (${EN.int(w)} points)` : ''}${line !== null ? `; line ${EN.sig(line, 4)}` : ''}${parabola !== null ? `, parabola ${EN.sig(parabola, 4)}` : ''}`,
    residual: (line, xName, x, e, w) => `${line ? 'Line' : 'Parabola'}: ${xName} = ${EN.sig(x, 5)}, residual ${EN.sig(e, 4)}${w > 1 ? ` (${EN.int(w)} points)` : ''}`,
    equalityAt: (c, R2, r2) => `c = ${EN.num(c, 1)}${R2 !== null ? `: R² = ${EN.num(R2, 4)}` : ''}${r2 !== null ? `, r² = ${EN.num(r2, 4)}` : ''}`,
    degree: (d, r2, adj) => `Degree ${d}${r2 !== null ? `: R² = ${EN.num(r2, 5)}` : ''}${adj !== null && Number.isFinite(adj) ? `, adjusted ${EN.num(adj, 5)}` : ''}`,
    qStart: (xx) => `t = 0: q(0) = ‖x‖² = ${EN.sig(xx, 5)}`,
    qMinimum: (t, least) => `Minimum at t* = ${EN.sig(t, 5)}: q(t*) = ‖z‖² = ${EN.sig(least, 5)}`,
    qAt: (t, q) => `t = ${EN.sig(t, 4)}: q(t) = ${EN.sig(q, 4)}`,
    meanPart: (name, ratio) => `${name} ${EN.num(ratio, 3)}`,
    means: (p, parts) => `p = ${EN.short(p, 4)}, M_p / M_∞: ${parts.join('; ')}`,
    holderAt: (theta, p, data, partner, p0) => {
      const parts = [];
      if (data !== null) parts.push(`bytes ${EN.num(data, 4)}`);
      if (partner !== null) parts.push(`partner (p0 = ${EN.plain(p0)}) ${EN.num(partner, 4)}`);
      return `θ = ${EN.num(theta, 3)}, p = ${p === Infinity ? '∞' : EN.short(p, 4)}${parts.length ? `: ${parts.join('; ')}` : ''}`;
    },
    evasionPart: (p, full, share) => `p = ${p === Infinity ? '∞' : p}, ${full ? 14 : 2} columns: ${EN.pct(share)}`,
    evasion: (eps, parts) => `ε = ${EN.num(eps, 2)}: ${parts.join('; ')}`,
    record: (isAttack, weight, z, score) => `${weight > 1 ? `${EN.int(weight)} ${isAttack ? 'attacks' : 'normal connections'}` : isAttack ? 'An attack' : 'A normal connection'} at (${EN.num(z[0], 2)}, ${EN.num(z[1], 2)}): score s = ${EN.num(score, 3)}, ${score > 0 ? 'alarm' : 'no alarm'}`,
  },
  download: {
    title: 'Download the code',
    text: 'The complete program in HTML, CSS and JavaScript, with no dependencies, in Italian and English, with the arrivals of the laboratory and the data of NSL-KDD, Anscombe and Galton inside: after extracting the archive it opens with a double click on index.html, even offline. With node homework9.js it prints the process (path, gaps, arrival times, counts, the laboratory), the inequalities of 1.B (Cauchy-Schwarz on the data, Anscombe\'s triangles, the law of r, Hölder, the worst attack), the parabola (R², r², the F test, the exact check) and the checks in the terminal; --lambda, --T, --R, --k, --seed, --data, --file (any CSV), --x, --y, --class, --log, --n, --c, --sigma and --shift change the parameters.',
    contents: 'Contents: index.html, style.css, homework9.js (data, computations, charts and command line), app.js (interface and texts), README.txt.',
    zip: 'Download homework9',
    online: 'Open the program online',
  },
  standalone: {
    subtitle: 'The Poisson process, simulated in three ways, with the laws of its gaps and of its arrival times proved and tested, and real arrivals from a laboratory; the inequalities of Cauchy-Schwarz and Hölder, the normalization of r and the worst attack on a linear detector; the regression with a parabola, R² and when it equals r².',
    course: 'Statistics, MSc in Cybersecurity, Sapienza University of Rome',
    online: 'Online version',
  },
};

export const HW9_TEXTS = { it, en };
