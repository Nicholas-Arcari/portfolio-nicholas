// src/pages/statistics/hw10/texts.js
// I testi dell'Homework #10 in italiano e in inglese, per la pagina del sito
// e per il programma scaricabile: le due versioni dicono le stesse cose con
// le stesse parole. Ogni numero arriva dagli argomenti (i calcoli) o dalle
// funzioni della libreria: nessuna frase contiene un risultato scritto a
// mano. Le sezioni di sole parole sono liste di blocchi (view.js, sezione 4):
// una stringa e' un paragrafo, { bold } un enunciato, { formulas } righe di
// formule.
import * as hw from './homework10.js';
import { glue } from './glue.js';
import { GUIDES } from './guides.js';
import { pParts } from './view.js';

/** The assignment as the professor wrote it, in English. */
const ORIGINAL = Object.freeze([
  'Modify the previous simulation to generate (1) Geometric Brownian Motion and (2) Mean-Reverting (Ornstein-Uhlenbeck) processes, and compare their trajectories.',
  'Show that the Poisson distribution is the limiting distribution of the Multinomial distribution as n to infinity, while keeping lambda fixed.',
  "Prove Markov's and Chebyshev's inequalities, optionally extending the argument to continuous distributions.",
]);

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
  // significant digits, for numbers whose size is not known in advance (errors, distances, variances)
  const sig = (v, digits = 4) => {
    if (missing(v)) return na;
    if (!Number.isFinite(v)) return v > 0 ? '∞' : '-∞';
    if (v === 0) return '0';
    const a = Math.abs(v);
    if (a >= 1e9 || a < 1e-4) {
      const { m, e } = pParts(1, Math.log10(a), digits - 1);
      return `${v < 0 ? '-' : ''}${local(m.toFixed(digits - 1))} ${times} 10^${e}`;
    }
    return num(v, Math.min(12, Math.max(0, digits - 1 - Math.floor(Math.log10(a)))));
  };
  const plain = (v) => (missing(v) ? na : local(String(Number(v.toPrecision(12)))));
  const pct = (v, digits = 1) => (missing(v) ? na : `${num(100 * v, digits)}%`);
  return {
    decimal,
    na,
    times,
    num,
    sig,
    plain,
    pct,
    int: (v) => num(v, 0),
    num3: (v) => num(v, 3),
    sig3: (v) => sig(v, 3),
    pct1: (v) => pct(v, 1),
    // a percentage without digits after the decimal point that say nothing: 5%, 0.1%
    pctPlain: (v) => `${plain(100 * v)}%`,
    // a number with its sign: +40, -20
    signed: (v, show = plain) => `${v > 0 ? '+' : ''}${show(v)}`,
    // a p-value: four decimals down to 0.001, then a power of ten, also below 10^-300 where p itself is 0
    p: (p, log10p = Math.log10(p)) => {
      if (missing(p) && missing(log10p)) return na;
      if (p >= 0.001) return local(p.toFixed(4));
      const { m, e } = pParts(p, log10p);
      return `${local(m.toFixed(2))} ${times} 10^${e}`;
    },
    // the last touch to the words of the guides: short formulas stay on one line, as in the blocks of view.js
    finish: glue,
  };
}

/** A date for the axis of a chart: "Jul 2025" on the first of a month, otherwise "17 Jul 25". */
const shortDate = (months) => (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  const month = months[m - 1].slice(0, 3);
  return d === 1 ? `${month} ${y}` : `${d} ${month} ${iso.slice(2, 4)}`;
};

// ---------------------------------------------------------------------------
// I numeri che le parole citano, calcolati una volta
// ---------------------------------------------------------------------------

/** A value computed the first time it is asked for. */
const once = (make) => {
  let value;
  return () => (value === undefined ? (value = make()) : value);
};

/** The mean and the variance of the daily scans, for the remark of 2.5 on counts that come in bursts. */
const scansSummary = once(() => hw.summary(Array.from(hw.SERIES.scans)));
/** The alarm rules of 3.6 as the page opens them, and their alarms in the days that follow the learnt ones. */
const openingAlarm = once(() => hw.alarmFacts(hw.ALARM_DEFAULT));
const laterAlarms = (rule) => openingAlarm().rows.find((r) => r.rule === rule).later;
/** The range where the share of rejections of r repetitions falls 95 times in 100, when the test is right. */
const usualShare = (r) => {
  const half = hw.normalQuantile(0.975) * Math.sqrt((hw.SIGNIFICANCE * (1 - hw.SIGNIFICANCE)) / r);
  return [hw.SIGNIFICANCE - half, hw.SIGNIFICANCE + half];
};
/** How long a path must be observed before a growth of `growth` is two standard errors away from zero. */
const yearsFor = (growth, sigma) => (2 * sigma / growth) ** 2;

// ---------------------------------------------------------------------------
// ITALIANO
// ---------------------------------------------------------------------------

const MONTHS_IT = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
/** A date of the series in words: 9 dicembre 2026. */
const dateIt = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_IT[m - 1]} ${y}`;
};
const IT = { ...formatters(',', '.', 'n/d', '×'), when: shortDate(MONTHS_IT) };
/** A percentage after an article or a preposition, as it is read aloud: il 5%, lo 0,5%, l'8%, nell'11%. */
const theIt = (word, shown) => {
  const stem = { il: 'l', nel: 'nell', al: 'all', del: 'dell' }[word];
  if (/^0/.test(shown)) return `${stem}o ${shown}`;
  return /^(8|11(?!\d)|1(?![\d.]))/.test(shown) ? `${stem}'${shown}` : `${word} ${shown}`;
};
const verdictIt = (p) => (p < hw.SIGNIFICANCE ? 'ipotesi rifiutata' : 'ipotesi non rifiutata');
/** What to say when a test rejects a hypothesis that is true by construction. */
const unluckyIt = (p) => (p < hw.SIGNIFICANCE ? ` Qui il test rifiuta un'ipotesi vera per costruzione: al livello ${theIt('del', IT.pctPlain(hw.SIGNIFICANCE))} capita una volta su ${IT.int(1 / hw.SIGNIFICANCE)}, e la 1.4 conta se capita davvero così di rado.` : '');
const timesIt = (bound, exact) => (exact > 0 ? `${IT.num(bound / exact, 1)} volte la probabilità vera` : 'ma la probabilità vera è zero');

const it = {
  fmt: IT,
  guides: GUIDES,
  original: ORIGINAL,
  ui: {
    index: 'Indice',
    indexTitle: `Indice dell'homework`,
    close: 'Chiudi',
    backToTop: 'Torna su',
    computing: 'Calcolo in corso...',
    language: 'Lingua',
    error: (message) => `Il calcolo non è riuscito: ${message}`,
  },
  axes: { time: 't' },
  sections: {
    assignment: '0. La consegna',
    processes: '1. Moto browniano geometrico e Ornstein-Uhlenbeck',
    bridge: '1.1 Dalla simulazione precedente al moto browniano',
    gbm: '1.2 Il moto browniano geometrico',
    ou: '1.3 Il processo di Ornstein-Uhlenbeck',
    compare: '1.4 Le traiettorie a confronto',
    tryPair: 'Prova: lo stesso rumore, due processi',
    error: '1.5 Quanto è precisa la simulazione a passi',
    tryEuler: 'Prova: il passo di Eulero',
    recognize: '1.6 Quale dei due? Riconoscerli da una traiettoria',
    tryGuess: 'Prova: indovinate il processo',
    real: '1.7 Due serie vere: scansioni SSH e prezzo di Ethereum',
    limit: '2. Dalla multinomiale alla Poisson',
    statement: '2.1 Il limite, dimostrato',
    transform: '2.2 La stessa cosa con la funzione generatrice',
    distance: '2.3 Quanto è vicina la Poisson',
    tryLimit: 'Prova: la mappa dei due conteggi',
    samples: '2.4 La stessa domanda, fatta ai dati',
    converse: '2.5 Il viceversa, e un esempio di sicurezza',
    inequalities: '3. Le disuguaglianze di Markov e di Chebyshev',
    markov: '3.1 Markov',
    chebyshev: '3.2 Chebyshev',
    equality: '3.3 Quando il limite è raggiunto',
    tryMasses: 'Prova: spostate le masse',
    continuous: `3.4 L'estensione alle leggi continue`,
    tighter: '3.5 Disuguaglianze più strette',
    alarm: '3.6 La soglia di un allarme',
    checks: '4. Verifiche',
    tests: '5. Riepilogo dei test statistici',
    history: '6. Contesto storico',
    conclusion: '7. Conclusioni',
  },
  controls: {
    jumps: (n) => `Salti per unità di tempo: n = ${IT.int(n)}`,
    newPaths: 'Nuove traiettorie',
    newNoise: 'Nuovo rumore',
    paths: 'Traiettorie',
    mu: (v) => `Crescita media μ = ${IT.plain(v)}`,
    sigma: (v) => `Volatilità σ = ${IT.plain(v)}`,
    theta: (v) => `Richiamo θ = ${IT.plain(v)}`,
    diffusion: (v) => `Rumore σ = ${IT.plain(v)}`,
    hundredSigma: (v) => `Rumore σ = ${IT.plain(hw.START * v)}`,
    shock: (v) => `Spinta: ${v === 0 ? 'nessuna' : IT.signed(v)}`,
    start: (v) => `Partenza: ${IT.plain(v)}`,
    level: (v) => `Livello m: ${IT.plain(v)}`,
    shockAt: (v) => `Istante della spinta: ${IT.plain(v)}`,
    process: 'Processo',
    steps: (n, dt) => `Passi: ${IT.int(n)} (Δt = ${IT.plain(dt)})`,
    series: 'Serie',
    model: 'Modello',
    trials: (n) => `Prove: n = ${IT.int(n)}`,
    map: 'La mappa mostra',
    inequality: 'Disuguaglianza',
    law: 'Legge',
    a: (v) => `Soglia a = ${IT.plain(v)}`,
    k: (v) => `Soglia a k = ${IT.plain(v)} deviazioni standard`,
    alpha: 'Falsi allarmi promessi, al più',
    training: 'Soglie imparate su',
  },
  assignment: {
    intro: [
      `La consegna chiede tre cose, e la pagina le prende nello stesso ordine. La parte 1 modifica la simulazione precedente perché generi il moto browniano geometrico e il processo di Ornstein-Uhlenbeck, e ne confronta le traiettorie. La parte 2 mostra che la legge di Poisson è il limite della multinomiale quando n cresce e λ resta fisso. La parte 3 dimostra le disuguaglianze di Markov e di Chebyshev, con l'estensione facoltativa alle leggi continue.`,
      `La simulazione di partenza è quella dell'Homework #9, il processo di Poisson costruito con passi brevi; la passeggiata aleatoria dell'Homework #3 fa da ponte. Il ciclo resta lo stesso, cambia solo l'incremento.`,
      `Quattro sezioni vanno oltre la richiesta: quanto sbaglia la simulazione a passi (1.5), come si riconosce il processo da una sola traiettoria (1.6), che cosa dicono due serie vere (1.7), quali disuguaglianze stringono di più e che soglia danno a un allarme (3.5 e 3.6). I riquadri "Prova" sono da usare: linee, punti e barre si trascinano, i grafici si ingrandiscono (Ctrl + rotella, due dita, oppure un rettangolo trascinato; doppio clic per tornare alla vista intera) e le voci delle legende nascondono le parti del disegno.`,
    ],
    originalTitle: 'Il testo originale della consegna',
    originalNote: 'Com\'è stato assegnato, in inglese.',
  },
  processes: {
    blocks: [
      `Un processo in tempo continuo è una quantità che cambia a caso mentre il tempo scorre. Quello dell'Homework #9 contava: saliva di 1 a ogni evento. I due di questa parte variano con continuità, e si comportano in modo opposto.`,
      `Il moto browniano geometrico (in breve GBM, dall'inglese) moltiplica: a ogni istante cresce o cala di una percentuale casuale, come un prezzo. Il processo di Ornstein-Uhlenbeck (OU) ritorna: più si allontana da un livello, più forte è la spinta che lo riporta indietro, come il carico di un server attorno al suo valore normale.`,
    ],
  },
  bridge: {
    intro: [
      `La simulazione dell'Homework #9 costruiva il processo di Poisson su una griglia di passi di durata Δt: a ogni passo il conteggio aumentava di 1 con probabilità λΔt, e altrimenti restava com'era. È un ciclo: il valore nuovo è il valore vecchio più un incremento casuale. Anche la passeggiata dell'Homework #3 è quel ciclo, con incrementi +1 e -1. Modificare la simulazione vuol dire tenere il ciclo e cambiare una riga sola.`,
    ],
    loop: `il ciclo:                     x_(i+1) = x_i + Δx_i,   t_i = i Δt

Poisson (Homework #9)         Δx = 1 con probabilità λΔt, altrimenti 0
passeggiata (Homework #3)     Δx = +√Δt oppure -√Δt, con probabilità 1/2
moto browniano                Δx = √Δt ε
moto browniano geometrico     Δx = μ x Δt + σ x √Δt ε
Ornstein-Uhlenbeck            Δx = θ (m - x) Δt + σ √Δt ε

ε ~ N(0, 1), un valore nuovo e indipendente a ogni passo`,
    scale: [
      `Perché √Δt e non Δt? In un tempo t ci sono t/Δt passi indipendenti, e le loro varianze si sommano. Un passo di ampiezza √Δt ha varianza Δt, quindi il totale ha varianza t, qualunque sia Δt. Con passi di ampiezza Δt il totale avrebbe varianza t Δt: affinando la griglia il caso sparirebbe. Con passi di ampiezza fissa crescerebbe senza limite.`,
    ],
    definition: 'Definizione. Il moto browniano W parte da W_0 = 0, ha incrementi indipendenti su intervalli disgiunti, W_t - W_s ~ N(0, t - s) per s < t, e traiettorie continue.',
    limit: [
      `La passeggiata con n passi per unità di tempo, divisa per √n, ci arriva quando n cresce. Il suo valore al tempo t somma circa nt segni indipendenti: ha media 0 e varianza t, e per il teorema del limite centrale (Homework #3) tende a N(0, t). Su intervalli disgiunti si sommano segni diversi, quindi gli incrementi sono indipendenti.`,
      `Vale lo stesso per il processo di Poisson di intensità n, tolta la media e diviso per √n: (N_t - nt)/√n ha media 0 e varianza t, e i suoi incrementi sono conteggi indipendenti. Che converga la traiettoria intera, e non solo i valori a un numero finito di istanti, è il teorema di Donsker (1951), qui citato e non dimostrato.`,
    ],
    names: { walk: 'Passeggiata, S_n/√n', poisson: 'Poisson senza la media, diviso √n', brownian: 'Moto browniano' },
    jumps: (n) => `n = ${IT.int(n)}`,
    tip: (name, t, v) => `${name}: t = ${IT.num(t, 3)}, valore ${IT.sig(v, 4)}`,
    pathsTitle: (n) => `Tre costruzioni diverse con n = ${IT.int(n)} salti per unità di tempo`,
    pathsNote: `Il Poisson senza la media scende in linea retta fra un evento e l'altro, e sale a ogni evento. Aumentando n le tre traiettorie diventano dello stesso tipo, anche se restano tre traiettorie diverse.`,
    distanceTitle: `Quanto il valore al tempo 1 è lontano dalla legge normale`,
    distanceNote: `In verticale, su scala logaritmica, la massima distanza fra la funzione di ripartizione esatta e quella normale. Con 100 volte più salti la distanza si divide per 10: scende come 1/√n. Trascinate la linea per cambiare n.`,
    readout: ({ n, count, squares, walk, poisson }) =>
      `n = ${IT.int(n)}. Distanza dalla legge normale al tempo 1: ${IT.sig(walk, 3)} per la passeggiata, ${IT.sig(poisson, 3)} per il Poisson. Somma dei quadrati dei salti: ${IT.plain(squares.walk)} per la passeggiata, ${IT.num(squares.poisson, 3)} per il Poisson (${IT.int(count)} eventi), ${IT.num(squares.brownian, 3)} per il moto browniano.`,
    after: [
      `La somma dei quadrati dei passi resta vicina alla durata anche quando i passi diventano piccolissimi: è la variazione quadratica. Per una funzione derivabile tenderebbe a zero. La regola che se ne ricava, (dW)² = dt, è quella che nella prossima sezione cambia la crescita del processo.`,
    ],
  },
  trajectories: {
    middle: { gbm: 'Mediana', ou: 'Livello m' },
    fanTitle: {
      gbm: (p) => `Traiettorie del GBM da S_0 = ${IT.plain(p.start)}, con μ = ${IT.plain(p.mu)} e σ = ${IT.plain(p.sigma)}`,
      ou: (p) => `Traiettorie dell'OU da x_0 = ${IT.plain(p.start)}, con m = ${IT.plain(p.level)}, θ = ${IT.plain(p.theta)} e σ = ${IT.plain(p.sigma)}`,
    },
    fanNote: {
      gbm: `La fascia contiene il 90% delle traiettorie a ogni istante. Le più alte escono dal grafico: sono poche, ma tirano su la media.`,
      ou: `La fascia contiene il 90% delle traiettorie a ogni istante. Dopo il rientro iniziale smette di allargarsi.`,
    },
    lawTitle: {
      gbm: (R) => `I valori di ${IT.int(R)} traiettorie e la densità lognormale esatta`,
      ou: (R) => `I valori di ${IT.int(R)} traiettorie e la densità normale esatta`,
    },
    lawNote: (T) => `All'apertura i valori sono quelli del tempo ${IT.plain(T)}; "Avvia" li mostra a ogni istante, da subito dopo la partenza.`,
    band: 'Fascia del 90%',
    paths: (n) => `${IT.int(n)} traiettorie`,
    mean: 'Media',
    measured: (R) => `Media di ${IT.int(R)} traiettorie`,
    values: 'Valori simulati',
    density: { gbm: 'Densità lognormale', ou: 'Densità normale' },
    time: (t) => `t = ${IT.num(t, 2)}`,
    inBand: (lo, hi) => `90% fra ${lo} e ${hi}`,
    lawTip: ({ from, to, count, total, time, expected }) => `t = ${IT.num(time, 1)}, fra ${IT.num(from, 1)} e ${IT.num(to, 1)}: ${IT.int(count)} traiettorie (${IT.pct1(count / total)}); la legge esatta ne prevede ${IT.pct1(expected)}`,
    endTitle: (T, R) => `Al tempo ${IT.plain(T)}: la teoria e ${IT.int(R)} traiettorie`,
    cols: { quantity: 'Quantità', theory: 'Teoria', measured: 'Simulazione' },
    rows: { mean: 'Media', median: 'Mediana', sd: 'Deviazione standard', low: 'Quantile 5%', high: 'Quantile 95%', below: 'Sotto il valore di partenza' },
  },
  gbm: {
    intro: [
      `Un prezzo che vale 100 e uno che vale 1 non si muovono degli stessi euro, ma spesso delle stesse percentuali. Il GBM traduce questa idea: in ogni istante la variazione è proporzionale al valore. μ è la crescita media, σ la volatilità, cioè l'ampiezza delle oscillazioni in proporzione al valore.`,
    ],
    theorem: 'Teorema. L\'equazione dS = μ S dt + σ S dW, con S_0 > 0, ha la soluzione S_t = S_0 exp((μ - σ²/2) t + σ W_t). Quindi ln S_t è normale, con media ln S_0 + (μ - σ²/2) t e varianza σ² t: S_t è lognormale, e sempre positivo.',
    proof: `dalla griglia, con t/Δt passi:
  S_(i+1) = S_i (1 + u_i),   u_i = μ Δt + σ √Δt ε_i
  ln S_(i+1) - ln S_i = ln(1 + u_i) = u_i - u_i²/2 + ...
                      = μ Δt + σ √Δt ε_i - (σ²/2) Δt ε_i² + (ordine Δt^(3/2))
  sommando sui passi:   Σ √Δt ε_i = W_t,     Σ Δt ε_i² → t
  ln S_t - ln S_0   →   (μ - σ²/2) t + σ W_t

con la formula di Itô, applicata a ln S:
  d(ln S) = dS/S - (1/2) (dS)²/S²,   (dS)² = σ² S² dt
          = (μ - σ²/2) dt + σ dW

i momenti, da E[e^(σ W_t)] = e^(σ² t/2):
  media     E S_t = S_0 e^(μt)
  mediana   S_0 e^((μ - σ²/2) t)
  varianza  S_0² e^(2μt) (e^(σ² t) - 1)`,
    proofNotes: [
      `Il passaggio che conta è u²/2. In una funzione derivabile i quadrati degli incrementi spariscono; qui u² contiene σ² Δt ε², che è dello stesso ordine di Δt, ed ε² vale 1 in media. Per la legge dei grandi numeri quei termini sommano a σ² t: la crescita della traiettoria tipica è μ - σ²/2, non μ. Il resto invece sparisce, perché t/Δt termini di ordine Δt^(3/2) sommano a un ordine √Δt.`,
      `Dalla soluzione segue il modo di simularlo: S(t + Δt) = S(t) exp((μ - σ²/2) Δt + σ √Δt ε). Questo passo è esatto, qualunque sia Δt, ed è quello usato qui. Quanto sbaglia invece il ciclo della 1.1 lo misura la 1.5.`,
    ],
    readout: (p, f) =>
      `Al tempo ${IT.plain(f.T)}, su ${IT.int(f.R)} traiettorie: media ${IT.num(f.end.mean, 1)} (esatta ${IT.num(hw.GBM.mean(f.T, p), 1)}), mediana ${IT.num(f.end.median, 1)} (esatta ${IT.num(hw.GBM.median(f.T, p), 1)}). Contro la lognormale esatta il test di Kolmogorov-Smirnov dà D = ${IT.num(f.ks.D, 4)}, p = ${IT.p(f.ks.p, f.ks.log10p)}: ${verdictIt(f.ks.p)}.${unluckyIt(f.ks.p)}`,
    after: (p) => {
      const g = hw.growthRate(p);
      const below = hw.belowStart('gbm', hw.HORIZON, p);
      const numbers = `Con questi valori μ - σ²/2 = ${IT.plain(Number(g.toFixed(6)))}`;
      let words = `${numbers}: la media e la mediana crescono tutte e due, ma la media più in fretta.`;
      if (g < 0 && p.mu > 0) words = `${numbers}, negativo, mentre μ è positivo: la media cresce e la traiettoria tipica scende. Le due cose stanno insieme perché poche traiettorie molto alte bastano a tirare su la media.`;
      else if (g < 0) words = `${numbers}: la traiettoria tipica scende, e più in fretta della media.`;
      else if (g === 0) words = `${numbers}: la mediana resta ferma al valore di partenza.`;
      return [`${words} Al tempo ${IT.plain(hw.HORIZON)} la probabilità di trovarsi sotto il valore di partenza è ${theIt('del', IT.pct1(below))}.`];
    },
  },
  ou: {
    intro: [
      `Qui gli scarti non si accumulano: più X è lontano dal livello m, più forte è il richiamo. θ è la forza del richiamo, σ l'ampiezza del rumore. Il modello è nato nel 1930 per la velocità di una particella in un fluido; oggi descrive tassi di interesse, latenze, carichi, qualunque misura che oscilla attorno al suo valore normale.`,
    ],
    theorem: 'Teorema. L\'equazione dX = θ (m - X) dt + σ dW, con θ > 0, ha la soluzione X_t = m + (x_0 - m) e^(-θt) + σ ∫_0^t e^(-θ(t-s)) dW_s. X_t è normale, con media m + (x_0 - m) e^(-θt) e varianza σ² (1 - e^(-2θt))/(2θ); per t → ∞ la sua legge tende a N(m, σ²/(2θ)).',
    proof: `il fattore integrante, Y_t = e^(θt) (X_t - m):
  dY = θ e^(θt) (X - m) dt + e^(θt) dX
     = θ e^(θt) (X - m) dt + θ e^(θt) (m - X) dt + σ e^(θt) dW
     = σ e^(θt) dW
  Y_t = Y_0 + σ ∫_0^t e^(θs) dW_s,   poi si divide per e^(θt)

la legge: l'integrale è il limite di somme di valori normali indipendenti
  Σ e^(-θ(t - s_i)) (W_(i+1) - W_i),   ciascuno con varianza e^(-2θ(t - s_i)) Δs
  Var X_t = σ² ∫_0^t e^(-2θ(t-s)) ds = σ² (1 - e^(-2θt)) / (2θ)
  Cov(X_s, X_t) = e^(-θ(t-s)) Var X_s      per s ≤ t

il passo esatto, con a = e^(-θ Δt):
  X(t + Δt) = m + a (X(t) - m) + √(σ² (1 - a²) / (2θ)) ε`,
    proofNotes: [
      `In dY non compare nessuna correzione come quella della 1.2: e^(θt) non è casuale, quindi non c'è un prodotto fra due incrementi casuali. I due termini con θ si cancellano, e resta il solo rumore.`,
      `La varianza si ferma perché due forze si equilibrano: il rumore aggiunge σ² per unità di tempo, il richiamo toglie 2θ volte la varianza. Il punto di equilibrio è σ²/(2θ). Uno scarto, grande o piccolo, si dimezza sempre nello stesso tempo, ln 2/θ.`,
    ],
    readout: (p, f) =>
      `Al tempo ${IT.plain(f.T)}, su ${IT.int(f.R)} traiettorie: media ${IT.num(f.end.mean, 2)} (esatta ${IT.num(hw.OU.mean(f.T, p), 2)}), deviazione standard ${IT.num(f.end.sd, 2)} (esatta ${IT.num(Math.sqrt(hw.OU.variance(f.T, p)), 2)}). Contro la normale esatta il test di Kolmogorov-Smirnov dà D = ${IT.num(f.ks.D, 4)}, p = ${IT.p(f.ks.p, f.ks.log10p)}: ${verdictIt(f.ks.p)}.${unluckyIt(f.ks.p)}`,
    after: (p) => [
      `Con θ = ${IT.plain(p.theta)} uno scarto si dimezza in ${IT.sig(hw.halfLife(p.theta), 3)} unità di tempo, e la deviazione standard si assesta a σ/√(2θ) = ${IT.sig(hw.stationarySd(p), 3)}.`,
      `Su una griglia il processo è un'autoregressione di ordine 1: il nuovo scarto è una frazione a = e^(-θΔt) del vecchio, più un rumore indipendente. La 1.6 usa questa forma per stimare i parametri.`,
    ],
  },
  compare: {
    names: { gbm: 'Browniano geometrico', ou: 'Ornstein-Uhlenbeck' },
    intro: [
      `Le differenze vengono quasi tutte da due termini dell'equazione, il rumore e il richiamo. Nel GBM il rumore è proporzionale al valore e nessuno corregge gli scarti; nell'OU il rumore è costante e ogni scarto viene riassorbito.`,
    ],
    cols: ['Che cosa', 'Browniano geometrico', 'Ornstein-Uhlenbeck'],
    rows: [
      ['Rumore', 'moltiplicativo, σ S dW: cresce con il valore', 'additivo, σ dW: sempre uguale'],
      ['Valori possibili', 'solo positivi', 'anche negativi'],
      ['Legge al tempo t', 'lognormale, con una coda lunga a destra', 'normale, simmetrica'],
      ['Media', 'S_0 e^(μt), esponenziale', 'm + (x_0 - m) e^(-θt), tende a m'],
      ['Traiettoria tipica', 'cresce o cala al tasso μ - σ²/2', 'oscilla attorno a m'],
      ['Varianza', 'S_0² e^(2μt) (e^(σ²t) - 1), senza limite se 2μ + σ² > 0', 'σ² (1 - e^(-2θt))/(2θ), si ferma a σ²/(2θ)'],
      ['Legge stazionaria', 'nessuna', 'N(m, σ²/(2θ))'],
      ['Effetto di una spinta', 'resta per sempre, nella stessa proporzione', 'svanisce come e^(-θt)'],
      ['Correlazione fra s e t', '√(s/t) per ln S: lenta', 'circa e^(-θ(t-s)): veloce'],
      ['Che cosa si stima male', 'la crescita μ', 'il richiamo θ'],
      ['Che cos\'è un\'anomalia', 'una variazione troppo grande', 'un livello troppo lontano da m'],
    ],
    reading: [`I due grafici misurano le righe che contano di più, varianza e memoria, sulle traiettorie della 1.2 e della 1.3 con i parametri scelti lì.`],
    plain: 'Browniano senza moltiplicazione, (σ S_0)² t',
    dots: 'Misurato sulle traiettorie',
    varianceTitle: 'La varianza fra le traiettorie al passare del tempo',
    varianceNote: `Scala logaritmica. All'inizio le due curve salgono insieme, perché il rumore è simile; poi una prosegue e l'altra si ferma.`,
    memoryTitle: 'La memoria: correlazione fra il valore al tempo 2 e quelli successivi',
    memoryNote: 'Per il GBM la correlazione è quella dei logaritmi.',
    lag: (v) => `Dopo ${IT.num(v, 1)}`,
    readout: ({ gbm, ou }) => {
      const last = gbm.memory.exact.length - 1;
      return `Al tempo ${IT.plain(gbm.T)} la varianza è ${IT.sig(hw.GBM.variance(gbm.T, gbm.params), 3)} per il GBM (misurata ${IT.sig(gbm.end.variance, 3)}) e ${IT.sig(hw.OU.variance(ou.T, ou.params), 3)} per l'OU (misurata ${IT.sig(ou.end.variance, 3)}). Fra i valori ai tempi ${IT.plain(gbm.T - gbm.memory.lags[last])} e ${IT.plain(gbm.T)} la correlazione è ${IT.num(gbm.memory.exact[last], 3)} per il GBM, ${IT.num(ou.memory.exact[last], 3)} per l'OU.`;
    },
    calibration: (c) => {
      const { repetitions, paths } = hw.CALIBRATION;
      const [lo, hi] = usualShare(repetitions);
      return [`La simulazione è giusta? Un solo p-value non basta a dirlo: se l'ipotesi è vera può uscire qualunque valore fra 0 e 1, e 1 volta su ${IT.int(1 / hw.SIGNIFICANCE)} esce sotto ${IT.plain(hw.SIGNIFICANCE)}. Conviene contare. Rifacendo ${IT.int(repetitions)} volte la simulazione con ${IT.int(paths)} traiettorie, e ogni volta il test, i rifiuti sono ${theIt('il', IT.pct1(c.gbm.share))} per il GBM e ${theIt('il', IT.pct1(c.ou.share))} per l'OU. La quota promessa è ${theIt('il', IT.pctPlain(hw.SIGNIFICANCE))}, e con ${IT.int(repetitions)} ripetizioni sono normali i valori fra ${theIt('il', IT.pct1(lo))} e ${theIt('il', IT.pct1(hi))}.`];
    },
  },
  tryPair: {
    intro: [
      `I due processi partono dallo stesso valore e ricevono lo stesso rumore, passo per passo: ogni differenza viene dalle equazioni. Trascinate le linee orizzontali per cambiare la partenza e il livello m. Il cursore "Spinta" dà a tutti e due lo stesso scossone nell'istante che scegliete, e le linee tratteggiate mostrano che cosa sarebbe successo senza.`,
    ],
    title: 'Lo stesso rumore nei due processi',
    calm: 'Senza la spinta',
    level: 'Livello m',
    handles: { start: (v) => `partenza ${IT.plain(v)}`, level: (v) => `m = ${IT.plain(v)}`, shock: (v) => `spinta ${IT.signed(v)}` },
    note: `Il rumore dell'OU è σ per la partenza, così all'inizio i due si muovono con la stessa ampiezza.`,
    lines: 'Le stesse linee, con i cursori',
    readout: ({ push, at, end, calm, left }) => {
      if (push === 0) return `Alla fine: GBM ${IT.num(end.gbm, 1)}, OU ${IT.num(end.ou, 1)}. Date una spinta per vedere chi la dimentica.`;
      return `Spinta di ${IT.signed(push)} al tempo ${IT.plain(at)}. Alla fine il GBM vale ${IT.num(end.gbm, 1)} invece di ${IT.num(calm.gbm, 1)}: in proporzione resta ${theIt('il', IT.pct(left.gbm, 0))} dell'effetto. L'OU vale ${IT.num(end.ou, 1)} invece di ${IT.num(calm.ou, 1)}: ne resta ${theIt('il', IT.pct1(left.ou))}.`;
    },
    noiseTitle: 'Il rumore comune ai due processi',
    noiseName: 'W_t',
    leftTitle: 'Quanto resta di una spinta dopo un certo tempo',
    later: (t) => `Dopo ${IT.num(t, 2)}`,
    after: [
      `Nel GBM una spinta moltiplica tutto il futuro per lo stesso fattore: la distanza in percentuale fra le due linee non cambia più. Nell'OU la distanza si riduce a e^(-θt) e la storia viene dimenticata. Per questo un allarme a soglia fissa ha senso per una misura che ritorna al suo livello, e non per una che vaga.`,
    ],
  },
  error: {
    intro: [
      `I passi usati nella 1.2 e nella 1.3 sono esatti perché le due equazioni si sanno risolvere. Per quasi tutte le altre resta solo il ciclo della 1.1, il metodo di Eulero-Maruyama, che tiene fermi i coefficienti per la durata di un passo. Qui, dove la soluzione esatta è nota, si può misurare quanto sbaglia.`,
    ],
    schemes: `dx = a(x) dt + b(x) dW

Eulero-Maruyama:   x_(i+1) = x_i + a(x_i) Δt + b(x_i) ΔW_i
Milstein:          lo stesso, più  (1/2) b(x_i) b'(x_i) (ΔW_i² - Δt)

GBM:   a = μ x,         b = σ x,    b b' = σ² x
OU:    a = θ (m - x),   b = σ,      b b' = 0:  i due metodi coincidono`,
    definition: [
      `L'errore forte confronta le traiettorie: la soluzione esatta X_T e quella a passi Y_n usano lo stesso moto browniano, e si misura e(n) = √(E (X_T - Y_n)²). Il metodo ha ordine p se e(n) scende come Δt^p: raddoppiando i passi l'errore si divide per 2^p.`,
    ],
    orders: `Eulero sul GBM con S_0 = 1, T = 1, Δt = 1/n: ogni passo moltiplica per un fattore
indipendente dagli altri, quindi le medie sono potenze e l'errore è esatto:
  E S²  = e^(2μ + σ²)
  E S Y = (e^(μΔt) (1 + μΔt + σ²Δt))^n
  E Y²  = ((1 + μΔt)² + σ²Δt)^n
  e(n)² = E S² - 2 E S Y + E Y²`,
    proof: [
      `Da dove viene l'ordine. Durante un passo il coefficiente b(x) cambia, ed Eulero lo ignora: l'errore principale di un passo è b b' (ΔW² - Δt)/2, che ha media 0 e deviazione standard proporzionale a Δt. Gli errori dei passi sono incorrelati, quindi si sommano le varianze: n passi danno n Δt² = T Δt, e la radice è √Δt. L'ordine è 1/2.`,
      `Milstein aggiunge proprio quel termine: ciò che resta è di ordine Δt^(3/2) per passo, e la somma dà ordine 1. Nell'OU il rumore non dipende da x, b' = 0, il termine non c'è: Eulero ha già ordine 1.`,
    ],
    names: { euler: 'Eulero sul GBM', milstein: 'Milstein sul GBM', ou: `Eulero sull'OU` },
    title: (p) => `L'errore al tempo 1 al crescere dei passi: σ = ${IT.plain(p.sigma)} per il GBM, θ = ${IT.plain(p.theta)} per l'OU`,
    dots: 'Misurato sulle traiettorie simulate',
    steps: (n) => `${IT.int(n)} passi`,
    note: 'Assi logaritmici: pendenza -1/2 vuol dire ordine 1/2, pendenza -1 ordine 1. Le linee sono le formule esatte, i punti le simulazioni.',
    tableTitle: 'Errore esatto e misurato, passi per passi',
    cols: { steps: 'Passi', euler: 'Eulero, GBM', milstein: 'Milstein, GBM', ou: 'Eulero, OU', measured: 'misurato' },
    readout: ({ euler, milstein, ou, R }) => {
      const [from, to] = hw.STRONG_STEPS.slice(-2);
      return `Passando da ${IT.int(from)} a ${IT.int(to)} passi l'errore si divide per ${IT.num(euler, 3)} con Eulero sul GBM (√2 = ${IT.num(Math.SQRT2, 3)}), per ${IT.num(milstein, 3)} con Milstein e per ${IT.num(ou, 3)} con Eulero sull'OU.${R ? ` I punti vengono da ${IT.int(R)} traiettorie.` : ''}`;
    },
    after: [
      `Se interessa solo la legge del valore finale, e non la singola traiettoria, anche Eulero sul GBM ha ordine 1: gli errori casuali si compensano in media (è l'errore debole). In pratica: il passo esatto quando esiste; altrimenti Milstein, oppure Eulero con passi molto più corti.`,
    ],
  },
  tryEuler: {
    intro: [
      `La traiettoria esatta e quella a passi, sullo stesso rumore. Con pochi passi Eulero perde le oscillazioni. Sull'OU può andare peggio: se θΔt > 2 ogni passo corregge lo scarto più del doppio, e la soluzione a passi oscilla sempre di più. Sul GBM può scendere sotto zero, cosa impossibile per quello vero.`,
    ],
    title: {
      ou: (e) => `OU: la soluzione esatta e ${IT.int(e.steps)} passi di Eulero`,
      gbm: (e) => `GBM: la soluzione esatta e ${IT.int(e.steps)} passi di Eulero`,
    },
    exact: 'Soluzione esatta',
    scheme: 'Eulero-Maruyama',
    level: 'Livello m',
    zero: 'Zero',
    readout: (e) => {
      const gap = `Alla fine le due distano ${IT.num(Math.abs(e.gap), 1)}; l'errore tipico, √(E (X_T - Y_n)²), è ${IT.sig(e.expected, 3)}.`;
      if (e.process === 'gbm') return `Δt = ${IT.plain(e.dt)}. ${gap}${e.negative ? ' Questa soluzione a passi è scesa sotto zero.' : ''}`;
      const product = e.theta * e.dt;
      if (!e.stable) return `Δt = ${IT.plain(e.dt)}, θΔt = ${IT.plain(product)}: ${product === 2 ? 'al limite della stabilità' : 'instabile'}, lo scarto non si smorza. ${gap}`;
      return `Δt = ${IT.plain(e.dt)}, θΔt = ${IT.plain(product)}: stabile. La varianza su cui si assesta è ${IT.sig(hw.eulerStationaryVariance(e.params, e.dt), 3)} invece di ${IT.sig(hw.stationarySd(e.params) ** 2, 3)}. ${gap}`;
    },
    after: [
      `La condizione si legge in una riga: a ogni passo lo scarto medio si moltiplica per 1 - θΔt, e si smorza solo se quel fattore sta fra -1 e 1, cioè se θΔt < 2. Anche quando è stabile, la varianza stazionaria è σ²/(2θ - θ²Δt), più grande di quella vera.`,
    ],
  },
  recognize: {
    intro: [
      `Nella pratica il processo non è noto: si vede una traiettoria e bisogna decidere. Se il traffico si è spostato, tornerà indietro da solo? Osservati ogni Δt, i due processi sono casi dello stesso modello, una retta con rumore.`,
    ],
    model: `y_(i+1) = c + b y_i + e_i,   e_i indipendenti, N(0, s²)

GBM, y = ln S:   b = 1,              c = (μ - σ²/2) Δt,   s² = σ² Δt
OU,  y = X:      b = e^(-θΔt) < 1,   c = m (1 - b),       s² = σ² (1 - b²)/(2θ)`,
    estimates: [
      `La retta dei minimi quadrati di y_(i+1) su y_i (Homework #8) stima b e c; da lì si ricavano i parametri. Con errori normali è anche la stima di massima verosimiglianza, dato il primo valore.`,
    ],
    estimators: `GBM:  σ² = Var(Δy)/Δt,    crescita μ - σ²/2 = (y_n - y_0)/T
      errore standard:  σ/√T per la crescita,  σ/√(2n) per σ
OU:   θ = -ln(b)/Δt,       m = c/(1 - b),   σ² = s² 2θ/(1 - b²)
      b stimato è in media più basso del vero di circa (1 + 3b)/n`,
    errors: [
      `La crescita del GBM si stima male. Il suo errore standard, σ/√T, dipende dalla durata T e non da quante volte si guarda: la stima è la pendenza fra il primo e l'ultimo punto, e i punti in mezzo non aggiungono niente. Con σ = ${IT.plain(hw.GBM_DEFAULT.sigma)} all'anno servono ${IT.int(yearsFor(hw.GBM_DEFAULT.mu, hw.GBM_DEFAULT.sigma))} anni perché una crescita ${theIt('del', IT.pctPlain(hw.GBM_DEFAULT.mu))} disti due errori standard da zero.`,
      `Nell'OU è il richiamo a essere difficile. b è stimato in difetto, quindi il richiamo sembra più forte di quello vero, e anche una traiettoria che non ritorna ne mostra uno. Serve un test.`,
    ],
    test: 'Test di Dickey e Fuller. Ipotesi nulla: b = 1, nessun ritorno (GBM). Alternativa: b < 1, ritorno a un livello (OU). La statistica è la t della pendenza nella regressione di y_(i+1) - y_i su y_i, e si rifiuta quando è molto negativa.',
    testNotes: [
      `Sembra un test t qualunque, ma non lo è. Se b = 1 la variabile y_i è una passeggiata aleatoria: la sua varianza cresce con i, il teorema del limite centrale non si applica e t non segue la legge di Student, ma una legge spostata a sinistra. La si trova per simulazione, e la pagina la rifà qui.`,
    ],
    nullTitle: (R, n) => `La statistica t su ${IT.int(R)} traiettorie di ${IT.int(n)} passi che non ritornano`,
    simulated: 'Simulazioni sotto l\'ipotesi nulla',
    normal: 'Legge normale, quella sbagliata',
    critical: (v) => `Soglia al 5%: ${IT.num(v, 2)}`,
    nullTip: ({ from, to, count, total, expected }) => `t fra ${IT.num(from, 2)} e ${IT.num(to, 2)}: ${IT.int(count)} traiettorie (${IT.pct1(count / total)}); la legge normale ne prevedrebbe ${IT.pct1(expected)}`,
    nullReadout: ({ mean, critical, wrong, right }) => `In media t vale ${IT.num(mean, 2)}. Con la soglia della legge normale, ${IT.num(hw.normalQuantile(hw.SIGNIFICANCE), 2)}, si vedrebbe un ritorno che non c'è ${theIt('nel', IT.pct1(wrong))} dei casi; con quella giusta, ${IT.num(critical, 2)}, ${theIt('nel', IT.pct1(right))}.`,
    powerIntro: [
      `Quanto spesso il test si accorge del richiamo quando c'è? Dipende da quante volte la serie ha avuto il tempo di tornare, cioè dalla durata dell'osservazione in unità di 1/θ.`,
    ],
    points: (n) => `${IT.int(n)} osservazioni`,
    powerTitle: (R) => `Quota di OU riconosciuti dal test (${IT.int(R)} serie per punto)`,
    powerTable: 'La potenza del test',
    level: 'Livello 5%',
    length: (v) => `Durata ${IT.plain(v)}/θ`,
    lengthCol: 'Durata, in unità di 1/θ',
    after: [
      `Le due curve quasi coincidono: ${IT.int(hw.POWER_POINTS[0])} osservazioni valgono quanto ${IT.int(hw.POWER_POINTS[1])} sulla stessa durata. E "non rifiutata" non vuol dire "è un GBM": può voler dire che la serie è troppo corta per vedere un ritorno.`,
    ],
  },
  tryGuess: {
    intro: [
      `Un GBM (il suo logaritmo) o un OU? Metà e metà, estratti a caso, con lo stesso rumore. Guardate la traiettoria e scegliete; poi confrontate la vostra risposta con quella del test. Più la durata è lunga rispetto a 1/θ, più il ritorno si vede.`,
    ],
    levels: { easy: `Facile, durata ${hw.QUIZ_LEVELS.easy}/θ`, medium: `Media, ${hw.QUIZ_LEVELS.medium}/θ`, hard: `Difficile, ${hw.QUIZ_LEVELS.hard}/θ` },
    levelLabel: 'Difficoltà',
    title: (round) => `Traiettoria ${IT.int(round)}: quale processo l'ha generata?`,
    path: 'La traiettoria da riconoscere',
    step: (i) => `Passo ${IT.int(i)}`,
    value: 'valore',
    question: 'È un',
    next: `Un'altra traiettoria`,
    ask: (p) => (p.played ? `Punteggio: voi ${IT.int(p.hits)} su ${IT.int(p.played)}, il test ${IT.int(p.testHits)} su ${IT.int(p.played)}.` : 'Scegliete: il processo e la risposta del test compaiono qui.'),
    answer: ({ truth, theta, t, critical, test, guess, score }) => {
      const truthName = truth === 'ou' ? `un Ornstein-Uhlenbeck con θ = ${IT.plain(theta)}` : 'un moto browniano geometrico';
      return `${guess === truth ? 'Giusto' : 'Sbagliato'}: era ${truthName}. Il test: t = ${IT.num(t, 2)}, ${t < critical ? 'sotto' : 'sopra'} la soglia ${IT.num(critical, 2)}, quindi dice ${test === 'ou' ? 'Ornstein-Uhlenbeck' : 'browniano geometrico'}${test === truth ? '' : ', e sbaglia'}. Punteggio: voi ${IT.int(score.hits)} su ${IT.int(score.played)}, il test ${IT.int(score.testHits)} su ${IT.int(score.played)}.`;
    },
    after: [
      `Il test vede un ritorno inesistente in 1 GBM su ${IT.int(1 / hw.SIGNIFICANCE)}, e riconosce un OU con la potenza della tabella qui sopra: con le traiettorie difficili va poco meglio di una moneta. L'occhio si inganna facilmente: anche una passeggiata senza richiamo sembra tornare sui suoi passi.`,
    ],
  },
  real: {
    names: { scans: 'Scansioni SSH', ether: 'Prezzo di Ethereum' },
    intro: [
      `Due serie giornaliere di ${IT.int(hw.SERIES_DAYS)} giorni, dal ${dateIt(hw.seriesDate(0))} al ${dateIt(hw.seriesDate(hw.SERIES_DAYS - 1))}. La prima conta gli indirizzi IP diversi che ogni giorno hanno provato la porta 22 (SSH) dei sensori di DShield: il rumore di fondo di Internet. La seconda è il prezzo in dollari di Ethereum, la rete delle chiavi dell'Homework #1. Di tutte e due si studiano i logaritmi, con il giorno come unità di tempo.`,
    ],
    sources: [
      { text: 'Scansioni: SANS Internet Storm Center, DShield, porta 22, campo "sources". Licenza CC BY-NC-SA 4.0.', label: 'isc.sans.edu', href: 'https://isc.sans.edu/data/port/22' },
      { text: 'Prezzo: Coin Metrics, Community Data, metrica PriceUSD. Licenza CC BY-NC 4.0.', label: 'github.com/coinmetrics', href: 'https://github.com/coinmetrics/data' },
    ],
    title: {
      scans: (model) => `Indirizzi al giorno sulla porta 22, e il modello ${model === 'ou' ? 'Ornstein-Uhlenbeck' : 'browniano geometrico'}`,
      ether: (model) => `Dollari per un ether, e il modello ${model === 'ou' ? 'Ornstein-Uhlenbeck' : 'browniano geometrico'}`,
    },
    band: 'Fascia del 95% del modello',
    line: { ou: 'Livello stimato', gbm: 'Crescita stimata' },
    date: (iso) => dateIt(iso),
    inBand: (lo, hi) => `95% fra ${lo} e ${hi}`,
    residualsTitle: (model) => `I residui del modello ${model === 'ou' ? 'Ornstein-Uhlenbeck' : 'browniano geometrico'}, in deviazioni standard`,
    residuals: 'Residui',
    normal: 'Legge normale',
    residualTip: ({ from, to, count, total, expected }) => `Fra ${IT.num(from, 2)} e ${IT.num(to, 2)}: ${IT.int(count)} giorni (${IT.pct1(count / total)}); la legge normale ne prevede ${IT.pct1(expected)}`,
    residualsNote: 'Il residuo è ciò che il modello non prevede del giorno dopo. Se il modello fosse giusto le barre seguirebbero la curva.',
    readout: ({ key, model, inside, days, residuals }) => `${key === 'scans' ? 'Scansioni' : 'Ethereum'}, modello ${model === 'ou' ? 'Ornstein-Uhlenbeck' : 'browniano geometrico'}: ${theIt('il', IT.pct1(inside))} dei ${IT.int(days)} giorni sta nella fascia del 95%. Residui oltre 4 deviazioni standard: ${IT.int(residuals.beyond)}, contro ${IT.num(residuals.expectedBeyond, 2)} attesi da una legge normale; curtosi ${IT.num(residuals.kurtosis, 1)} invece di 3.`,
    tableTitle: 'Le due serie sotto i due modelli',
    cols: { quantity: 'Quantità' },
    rows: {
      sd: 'Deviazione standard della variazione giornaliera del logaritmo',
      growth: 'Crescita al giorno (errore standard)',
      b: 'b stimato',
      half: 'Tempo di dimezzamento di uno scarto, giorni',
      corrected: 'Lo stesso, tolta la distorsione di b',
      level: 'Livello stimato',
      t: 'Statistica di Dickey e Fuller',
      p: 'p-value, dalla simulazione',
      insideOu: 'Giorni nella fascia dell\'OU',
      insideGbm: 'Giorni nella fascia del GBM',
      box: 'Variazioni incorrelate? p-value di Ljung e Box',
      squares: 'Quadrati incorrelati? p-value di Ljung e Box',
      kurtosis: 'Curtosi delle variazioni',
    },
    tableNote: 'La fascia del GBM si allarga come √t, quella dell\'OU no: una serie che ritorna resta sempre dentro la prima, e ogni tanto esce dalla seconda.',
    growth: (v, se) => `${IT.num(v, 5)} (${IT.num(se, 5)})`,
    none: 'nessun ritorno',
    after: ({ scans, ether, p }) => [
      `Le scansioni ritornano. t = ${IT.num(scans.t, 2)} è molto sotto la soglia ${IT.num(scans.critical, 2)}${p.scans === null ? '' : ` (p = ${IT.p(p.scans)}, il più piccolo possibile con questa simulazione)`}, e uno scarto si dimezza in ${IT.num(scans.ou.halfLife, 1)} giorni. L'OU è però un'approssimazione: ogni tanto arriva un giorno che una legge normale non prevede, e i residui sono ancora correlati fra loro (p = ${IT.p(scans.residuals.ou.box.p, scans.residuals.ou.box.log10p)}).`,
      `Nel prezzo il ritorno non si vede. t = ${IT.num(ether.t, 2)} non esclude la passeggiata${p.ether === null ? '' : ` (p = ${IT.num(p.ether, 2)})`}. Le variazioni giornaliere non mostrano correlazione (p = ${IT.num(ether.residuals.gbm.box.p, 2)}), come vuole il GBM, ma i loro quadrati sì (p = ${IT.p(ether.residuals.gbm.squares.p, ether.residuals.gbm.squares.log10p)}): i giorni agitati arrivano a gruppi, e una volatilità costante è una semplificazione.`,
      `Due cautele. Non rifiutare il GBM non lo dimostra: con due anni di dati un ritorno molto lento sfuggirebbe al test, come dice la 1.6. E la linea della crescita passa per il primo e per l'ultimo giorno per costruzione, perché la crescita stimata è la loro differenza divisa per il tempo: non è una previsione.`,
    ],
  },
  limit: {
    blocks: [
      `Si fanno n prove indipendenti, e ogni prova può dare uno fra alcuni tipi di evento. I conteggi dei tipi seguono la legge multinomiale. Qui le prove sono tantissime e ogni tipo è raro: il tipo i ha probabilità λ_i/n, così il suo conteggio atteso resta λ_i anche quando n cresce. Quando i tipi sono più d'uno, "tenere fisso λ" vuol dire questo: λ è la lista dei conteggi attesi, λ_1, ..., λ_r.`,
      `Il risultato: al limite i conteggi sono variabili di Poisson, una per tipo, indipendenti fra loro. Con un tipo solo è il limite della binomiale, quello della griglia di lanci dell'Homework #9.`,
      `Una precisazione. Le probabilità devono sommare a 1, quindi c'è anche l'esito "nessuno di questi tipi", con probabilità 1 - Λ/n, dove Λ = λ_1 + ... + λ_r. Il suo conteggio è n meno tutti gli altri: cresce con n, e non tende a nessuna Poisson. Il teorema parla dei tipi rari.`,
    ],
  },
  statement: {
    blocks: [
      { bold: 'Teorema. Siano N_1, ..., N_r i conteggi dei tipi rari in n prove indipendenti, con probabilità λ_1/n, ..., λ_r/n. Per ogni scelta di x_1, ..., x_r, se n → ∞ con i λ_i fissi, P(N_1 = x_1, ..., N_r = x_r) → Π_i e^(-λ_i) λ_i^(x_i)/x_i!. Al limite i conteggi sono Poisson(λ_i), indipendenti.' },
      { formulas: `s = x_1 + ... + x_r,   Λ = λ_1 + ... + λ_r

P_n(x) = n!/(x_1! ... x_r! (n - s)!) · Π_i (λ_i/n)^(x_i) · (1 - Λ/n)^(n - s)

       = Π_i λ_i^(x_i)/x_i!  ·  A  ·  B  ·  C

  A = n!/((n - s)! n^s) = (1 - 1/n)(1 - 2/n) ... (1 - (s - 1)/n)   →  1
  B = (1 - Λ/n)^n                                                  →  e^(-Λ)
  C = (1 - Λ/n)^(-s)                                               →  1

P_n(x)  →  e^(-Λ) Π_i λ_i^(x_i)/x_i!  =  Π_i [ e^(-λ_i) λ_i^(x_i)/x_i! ]` },
      `I tre limiti, uno per uno. A è il prodotto di s - 1 fattori, e s è fisso: il loro numero non cresce con n, ciascuno tende a 1, quindi tende a 1 anche il prodotto. Per B si passa al logaritmo: n ln(1 - Λ/n) = -Λ - Λ²/(2n) - ... → -Λ. C è una potenza fissa di un numero che tende a 1.`,
      `L'ultimo passaggio distribuisce e^(-Λ) = Π_i e^(-λ_i) fra i tipi. La probabilità congiunta diventa un prodotto di fattori, ciascuno con un solo conteggio: è la definizione di indipendenza, e ogni fattore è una probabilità di Poisson.`,
      `La dimostrazione non cambia se le probabilità non sono esattamente λ_i/n, purché n p_i → λ_i. E vale per qualunque insieme di conteggi, non solo per uno alla volta: se le P_n convergono una per una a una P che somma a 1, anche Σ_x |P_n(x) - P(x)| → 0 (lemma di Scheffé). Infatti Σ_x (P(x) - P_n(x)) = 0, quindi la somma dei valori assoluti è il doppio della somma delle sole parti positive (P(x) - P_n(x))^+: ciascuna tende a 0 e non supera mai P(x), che ha somma 1.`,
    ],
  },
  transform: {
    blocks: [
      `La funzione generatrice G(z) = E[z_1^(N_1) ... z_r^(N_r)] contiene tutta la legge: il coefficiente di z_1^(x_1) ... z_r^(x_r) è la probabilità di quei conteggi. Per prove indipendenti è un prodotto, e il limite si legge in una riga.`,
      { formulas: `una prova:   vale z_i se esce il tipo i, 1 se non esce nessuno
             (1 - Λ/n) + Σ_i (λ_i/n) z_i  =  1 + Σ_i λ_i (z_i - 1)/n

n prove:     G_n(z) = (1 + Σ_i λ_i (z_i - 1)/n)^n  →  exp(Σ_i λ_i (z_i - 1))
                    = Π_i e^(λ_i (z_i - 1))

una Poisson: E z^N = Σ_k e^(-λ) (λz)^k/k! = e^(-λ) e^(λz) = e^(λ(z - 1))` },
      `Il limite è il prodotto delle funzioni generatrici di r Poisson: di nuovo Poisson, di nuovo indipendenti. Che dalla convergenza delle funzioni generatrici, per z_i fra 0 e 1, segua quella delle probabilità è il teorema di continuità; la dimostrazione della 2.1 non ne ha bisogno.`,
    ],
  },
  distance: {
    blocks: [
      `Un limite dice dove si arriva, non quanto manca. Per misurarlo serve una distanza fra le due leggi. La variazione totale è la più grande differenza fra le probabilità che le due danno allo stesso evento: TV(P, Q) = max_A |P(A) - Q(A)| = (1/2) Σ_x |P(x) - Q(x)|.`,
      { formulas: `il rapporto dipende solo dal totale s = x_1 + ... + x_r:
  P_n(x)/P(x) = (1 - 1/n)(1 - 2/n) ... (1 - (s - 1)/n) · (1 - Λ/n)^(n - s) · e^Λ

quindi la distanza è quella fra i totali:
  TV = (1/2) Σ_s |P(Bin(n, Λ/n) = s) - P(Poisson(Λ) = s)|

sviluppando il logaritmo del rapporto, per n grande:
  P_n(x)/P(x) - 1 ≈ (s - (s - Λ)²)/(2n)
  TV ≈ E|(N - Λ)² - N|/(4n),   N ~ Poisson(Λ)` },
      `Dato il totale, le due leggi lo dividono fra i tipi allo stesso modo (2.5): per questo la distanza non dipende da quanti sono i tipi, ma solo da Λ. E scende come 1/n.`,
      { bold: 'Teorema (Le Cam, 1960). TV ≤ Λ²/n.' },
      `Dimostrazione, abbinando le due leggi prova per prova. Il totale multinomiale è la somma di n variabili Bernoulli(p), con p = Λ/n. Una Poisson(Λ) è la somma di n Poisson(p) indipendenti. Una Bernoulli(p) e una Poisson(p) distano (1/2)(|1 - p - e^(-p)| + |p - p e^(-p)| + P(Poisson ≥ 2)) = p(1 - e^(-p)) ≤ p², quindi si possono costruire sullo stesso esperimento in modo che siano diverse con probabilità al più p². Le due somme sono diverse solo se lo è almeno una coppia: la probabilità è al più n p² = Λ²/n, e la distanza fra due leggi non supera mai la probabilità che due variabili con quelle leggi siano diverse.`,
      `Barbour e Hall (1984) migliorano la costante con un altro metodo, qui citato e non dimostrato: TV ≤ (1 - e^(-Λ)) Λ/n. Infine la dipendenza: due conteggi multinomiali hanno covarianza -n (λ_i/n)(λ_j/n) = -λ_i λ_j/n, negativa, perché una prova usata da un tipo è persa per gli altri. Al crescere di n svanisce anche lei.`,
    ],
  },
  tryLimit: {
    intro: [
      `Ogni casella è una coppia di conteggi: x eventi del primo tipo e y del secondo. Trascinate il punto per cambiare i due conteggi attesi (λ_1; λ_2), e il cursore per cambiare il numero di prove. La mappa delle differenze mostra quali coppie la multinomiale rende più o meno probabili della Poisson: più il colore è pieno, più grande è la differenza. Con tante prove si svuota.`,
    ],
    maps: { difference: 'Differenza', multinomial: 'Multinomiale', poisson: 'Due Poisson' },
    canvasLabel: 'Mappa delle probabilità dei due conteggi, con il punto dei conteggi attesi da trascinare',
    axes: { x: 'x', y: 'y' },
    handle: ([a, b]) => `λ = (${IT.plain(a)}; ${IT.plain(b)})`,
    cell: ({ x, y, multinomial, poisson, difference }) => `(${x}; ${y}): multinomiale ${IT.sig(multinomial, 3)}, due Poisson ${IT.sig(poisson, 3)}, differenza ${IT.sig(difference, 3)}`,
    more: 'Più probabile con la multinomiale',
    less: 'Più probabile con le due Poisson',
    mean: 'Conteggi attesi',
    probability: 'Probabilità',
    readout: ({ lambda, n, L, distance, first, barbourHall, leCam, correlation }) =>
      `n = ${IT.int(n)}, λ = (${IT.plain(lambda[0])}; ${IT.plain(lambda[1])}), Λ = ${IT.plain(L)}. Distanza esatta ${IT.sig(distance, 3)}; al primo ordine ${IT.sig(first, 3)}; limite di Barbour e Hall ${IT.sig(barbourHall, 3)}, di Le Cam ${IT.sig(leCam, 3)}${leCam > 1 ? ' (sopra 1 non dice niente)' : ''}. Correlazione fra i due conteggi: ${IT.sig(correlation, 3)} con la multinomiale, 0 con le due Poisson.`,
    lines: { exact: 'Distanza esatta', first: 'Primo ordine', barbourHall: 'Limite di Barbour e Hall', leCam: 'Limite di Le Cam' },
    distanceTitle: (lambda) => `La distanza fra le due leggi con λ = (${IT.plain(lambda[0])}; ${IT.plain(lambda[1])}), al crescere delle prove`,
    trials: (n) => `n = ${IT.int(n)}`,
    distanceNote: 'Assi logaritmici: tutte le linee scendono come 1/n. Trascinate la linea verticale per cambiare n.',
    tableTitle: 'La distanza e i suoi limiti',
    cols: { n: 'Prove n' },
    after: [
      `Quando n è almeno dieci volte Λ la stima al primo ordine sbaglia meno del 10%. I due limiti sono più larghi ma non chiedono conti: servono quando la distanza esatta non si può calcolare, per esempio se le prove hanno probabilità diverse.`,
    ],
  },
  samples: {
    intro: [
      `Le formule dicono che la distanza va a zero; i dati se ne accorgono? Per ogni n si simulano ${IT.int(hw.SAMPLES)} campioni di ${IT.int(hw.VECTORS)} coppie di conteggi multinomiali, e ogni volta il test chi-quadro confronta la tabella delle coppie con quella di due Poisson indipendenti. Non serve estrarre tutte le prove, che arrivano a ${IT.int(hw.SAMPLE_TRIALS[hw.SAMPLE_TRIALS.length - 1])}: quelle senza eventi si saltano con un salto geometrico.`,
    ],
    title: (s) => `Conteggi multinomiali contro due Poisson, λ = (${IT.plain(s.lambda[0])}; ${IT.plain(s.lambda[1])})`,
    cols: { n: 'Prove n', distance: 'Distanza esatta', correlation: 'Correlazione misurata', exact: 'Correlazione esatta', rejected: 'Campioni che rifiutano le Poisson' },
    readout: (s) => {
      const [a, b] = [s.rows[0], s.rows[s.rows.length - 1]];
      return `Con ${IT.int(a.n)} prove il test distingue le due leggi ${theIt('nel', IT.pct1(a.rejected))} dei campioni, con ${IT.int(b.n)} ${theIt('nel', IT.pct1(b.rejected))}: la quota di errore promessa è ${theIt('il', IT.pctPlain(hw.SIGNIFICANCE))}.`;
    },
    after: [
      `Con poche prove il test vede soprattutto la dipendenza: se un tipo ha preso molti eventi l'altro ne ha pochi, e la correlazione è negativa. Da circa 100 prove in poi i rifiuti sono quelli di un'ipotesi vera. Non vuol dire che le leggi siano uguali: con n = 100 la distanza è ancora ${IT.sig(hw.totalVariation(100, 3), 3)}, ma ${IT.int(hw.VECTORS)} coppie non bastano a vederla.`,
    ],
  },
  converse: {
    blocks: [
      `Il legame vale anche al contrario: partendo da conteggi di Poisson, il totale riporta alla multinomiale.`,
      { bold: 'Proposizione. Se N_1, ..., N_r sono Poisson(λ_i) indipendenti, allora, dato il totale N_1 + ... + N_r = s, il vettore dei conteggi è multinomiale con s prove e probabilità λ_i/Λ.' },
      { formulas: `il totale è Poisson(Λ), perché somma di Poisson indipendenti:

P(N = x | totale s) = Π_i e^(-λ_i) λ_i^(x_i)/x_i!  ÷  e^(-Λ) Λ^s/s!
                    = s!/(x_1! ... x_r!) · Π_i (λ_i/Λ)^(x_i)

per esempio  λ = (2; 1),  x = (2; 1),  s = 3:
  due Poisson dato il totale ${IT.num(hw.poissonGivenTotal([2, 1], [2, 1]), 6)}     multinomiale ${IT.num(hw.multinomialSplit([2, 1], [2, 1]), 6)}` },
      `È anche il motivo per cui nella 2.3 bastavano i totali. E spiega un uso pratico: nei registri di un server si contano gli attacchi, per tipo, su un numero enorme di richieste. Se ogni richiesta è un attacco per conto suo, con una probabilità piccola, i conteggi per tipo sono quasi Poisson indipendenti, anche senza sapere quante richieste sono passate.`,
      `Tutto sta in "per conto suo". Le scansioni SSH della 1.7 non rispettano questa ipotesi: una Poisson ha la varianza uguale alla media, qui la varianza dei conteggi giornalieri è ${IT.int(scansSummary().variance / scansSummary().mean)} volte la media. Gli indirizzi arrivano a gruppi, per esempio quando una campagna accende molte macchine insieme, e un modello di Poisson sottovaluterebbe di molto i giorni estremi.`,
    ],
  },
  inequalities: {
    blocks: [
      `Spesso di una quantità casuale si conoscono la media e la varianza, non la legge. Che cosa si può dire allora dei valori estremi? Le disuguaglianze di Markov e di Chebyshev danno un limite superiore alla loro probabilità che vale sempre, qualunque sia la legge. Costano poco: una riga di dimostrazione, e nessuna ipotesi oltre alla media e alla varianza finite.`,
    ],
  },
  markov: {
    blocks: [
      { bold: 'Teorema (Markov). Se X ≥ 0 ha media finita, per ogni a > 0 vale P(X ≥ a) ≤ E X/a.' },
      { formulas: `X discreta, con valori x_i ≥ 0 e probabilità p_i:

E X  =  Σ_i x_i p_i
     ≥  Σ_(i: x_i ≥ a) x_i p_i       i termini tolti sono x_i p_i ≥ 0
     ≥  Σ_(i: x_i ≥ a) a p_i         in quelli rimasti x_i ≥ a
     =  a P(X ≥ a)` },
      `Due sole disuguaglianze, e si usano due ipotesi: X ≥ 0 nella prima, la soglia nella seconda. Senza X ≥ 0 il teorema è falso: se X vale -1 o 1 con probabilità 1/2 la media è 0, ma P(X ≥ 1) = 1/2.`,
      `C'è anche una dimostrazione con un disegno. Per X ≥ 0 la media è un'area: X = ∫_0^∞ 1{X ≥ t} dt, e prendendo le medie E X = ∫_0^∞ P(X ≥ t) dt, l'area sotto la curva t → P(X ≥ t). Da 0 ad a la curva resta almeno P(X ≥ a), quindi sotto di lei sta il rettangolo di base a e altezza P(X ≥ a). La sua area, a P(X ≥ a), non supera quella sotto la curva, E X. Il grafico sotto le masse, nella "Prova" della 3.3, è questo disegno.`,
    ],
  },
  chebyshev: {
    blocks: [
      { bold: 'Teorema (Chebyshev). Se X ha media μ e varianza σ² finite, per ogni ε > 0 vale P(|X - μ| ≥ ε) ≤ σ²/ε². Con ε = kσ: P(|X - μ| ≥ kσ) ≤ 1/k².' },
      { formulas: `è Markov per Y = (X - μ)², che è sempre ≥ 0 e ha media σ²:

  |X - μ| ≥ ε   se e solo se   Y ≥ ε²
  P(|X - μ| ≥ ε) = P(Y ≥ ε²) ≤ E Y/ε² = σ²/ε²

direttamente, per X discreta:
  σ² = Σ_i (x_i - μ)² p_i ≥ Σ_(i: |x_i - μ| ≥ ε) (x_i - μ)² p_i ≥ ε² P(|X - μ| ≥ ε)` },
      `X può essere negativa: basta che lo scarto al quadrato non lo sia. E non dice niente per k ≤ 1, perché il limite è almeno 1.`,
      `Ne segue subito la legge debole dei grandi numeri. La media di n valori indipendenti con varianza σ² ha varianza σ²/n, quindi P(|X̄ - μ| ≥ ε) ≤ σ²/(nε²) → 0. È la disuguaglianza usata nell'Homework #3 per l'errore della frequenza relativa.`,
    ],
  },
  equality: {
    blocks: [
      `I limiti non si possono migliorare se si conoscono solo quei numeri, perché per alcune leggi sono raggiunti.`,
      { formulas: `Markov,  media m ≤ a:
  P(X = 0) = 1 - m/a,   P(X = a) = m/a
  E X = m,   P(X ≥ a) = m/a = E X/a

Chebyshev,  media μ, deviazione standard σ, k ≥ 1:
  P(X = μ) = 1 - 1/k²,   P(X = μ - kσ) = P(X = μ + kσ) = 1/(2k²)
  Var X = (kσ)²/k² = σ²,   P(|X - μ| ≥ kσ) = 1/k²` },
      `Queste sono le sole leggi con l'uguaglianza in Markov: nella dimostrazione le due disuguaglianze diventano uguaglianze solo se fra 0 e a non c'è massa, e se sopra a non ce n'è. Per avere un limite più piccolo bisogna sapere qualcosa di più sulla legge: se ne occupa la 3.5.`,
    ],
  },
  tryMasses: {
    intro: [
      `Una legge sui punti da 0 a 10. Trascinate la cima di una barra per cambiarne la probabilità: le altre si ridistribuiscono in proporzione, così la somma resta 1. Trascinate il punto sull'asse per cambiare la soglia. Gli esempi pronti comprendono i due casi in cui il limite è raggiunto.`,
    ],
    names: { markov: 'Markov', chebyshev: 'Chebyshev' },
    presets: { decreasing: 'Decrescente', flat: 'Uniforme', markov: 'Uguaglianza in Markov', chebyshev: 'Uguaglianza in Chebyshev' },
    presetsLabel: 'Esempi',
    canvasLabel: 'Barre delle probabilità dei valori da 0 a 10, da trascinare, con la soglia sull\'asse',
    threshold: (inequality, x, eps) => (inequality === 'markov' ? `a = ${IT.num(x, 2)}` : `μ + ε = ${IT.num(x, 2)}, ε = ${IT.num(eps, 2)}`),
    mass: (x, p) => `P(X = ${x}) = ${IT.num(p, 3)}`,
    masses: 'Sotto la soglia',
    beyond: { markov: 'Dalla soglia in su', chebyshev: 'Lontane almeno ε dalla media' },
    mean: 'Media',
    thresholdName: { markov: 'Soglia a', chebyshev: 'Soglie μ ± ε' },
    readout: (f) => {
      const tight = Math.abs(f.bound - f.exact) < 1e-9 ? 'il limite è raggiunto' : timesIt(f.bound, f.exact);
      if (f.inequality === 'markov') return `E X = ${IT.num(f.law.mean, 2)}. P(X ≥ ${IT.num(f.threshold, 2)}) = ${IT.num(f.exact, 3)}; il limite è E X/a = ${IT.num(f.bound, 3)}: ${tight}.${f.bound >= 1 ? ' Un limite da 1 in su non dice niente.' : ''}`;
      return `μ = ${IT.num(f.law.mean, 2)}, σ² = ${IT.num(f.law.variance, 2)}. P(|X - μ| ≥ ${IT.num(f.threshold, 2)}) = ${IT.num(f.exact, 3)}; il limite è σ²/ε² = ${IT.num(f.bound, 3)}: ${tight}.${f.bound >= 1 ? ' Un limite da 1 in su non dice niente.' : ''}`;
    },
    survivalTitle: { markov: 'La media è l\'area sotto la curva, e il rettangolo ci sta dentro', chebyshev: 'Lo stesso per (X - μ)², che ha media σ²' },
    survivalAxes: { markov: { x: 't', y: 'P(X ≥ t)' }, chebyshev: { x: 't', y: 'P((X - μ)² ≥ t)' } },
    area: { markov: (v) => `Area sotto la curva: E X = ${IT.num(v, 2)}`, chebyshev: (v) => `Area sotto la curva: σ² = ${IT.num(v, 2)}` },
    rectangle: 'Rettangolo: soglia per probabilità',
    corner: (f) => `Soglia ${IT.num(f.level, 2)}, probabilità ${IT.num(f.exact, 3)}: il rettangolo ha area ${IT.num(f.level * f.exact, 3)}, la curva ${IT.num(f.area, 3)}`,
    survivalTip: (t, s) => `t = ${IT.num(t, 2)}, probabilità ${IT.num(s, 3)}`,
    survivalNote: 'La disuguaglianza dice che il rettangolo sta sotto la curva. Quello che avanza fra i due è ciò che il limite spreca.',
    after: [
      `Provate a togliere tutto lo spreco. Per Markov ci si riesce solo spostando tutta la massa su 0 e sulla soglia; ogni massa altrove aggiunge area sotto la curva senza alzare il rettangolo.`,
    ],
  },
  continuous: {
    intro: [
      `La parte facoltativa della consegna. Per le leggi con una densità le due dimostrazioni restano le stesse, con gli integrali al posto delle somme.`,
    ],
    proofs: `Markov, X ≥ 0 con densità f:
  E X = ∫_0^∞ x f(x) dx  ≥  ∫_a^∞ x f(x) dx  ≥  ∫_a^∞ a f(x) dx  =  a P(X ≥ a)

Chebyshev, X con densità f, media μ, varianza σ²:
  σ² = ∫ (x - μ)² f(x) dx  ≥  ∫_(|x - μ| ≥ ε) (x - μ)² f(x) dx  ≥  ε² P(|X - μ| ≥ ε)

qualunque legge, discreta, continua o mista:
  a 1{X ≥ a} ≤ X   per X ≥ 0   →   a P(X ≥ a) ≤ E X`,
    general: [
      `L'ultima riga è la dimostrazione generale. 1{X ≥ a} vale 1 se X ≥ a e 0 altrimenti: nel primo caso a ≤ X, nel secondo 0 ≤ X. La media di 1{X ≥ a} è la probabilità P(X ≥ a), e prendere la media conserva le disuguaglianze. Anche il disegno della 3.1 vale per ogni legge: la curva t → P(X ≥ t) diventa continua, e il rettangolo ci sta sempre sotto.`,
    ],
    laws: { uniform: 'Uniforme su (0; 2)', exponential: 'Esponenziale', lognormal: 'Lognormale', pareto: 'Pareto', normal: 'Normale' },
    negative: 'La normale prende anche valori negativi: Markov non si può applicare. Il grafico mostra Chebyshev.',
    aLabel: (a) => `a = ${IT.plain(a)}`,
    kLabel: (k) => `k = ${IT.plain(k)}`,
    title: (key, f) => {
      const name = { uniform: 'uniforme', exponential: 'esponenziale', lognormal: 'lognormale', pareto: 'di Pareto', normal: 'normale' }[key];
      return f.inequality === 'markov' ? `Legge ${name}, media 1: la probabilità oltre a = ${IT.plain(f.threshold)}` : `Legge ${name}, media 1: la probabilità a più di ${IT.plain(f.k)} deviazioni standard`;
    },
    axes: { x: 'x', y: 'densità' },
    density: 'Densità',
    tail: 'Probabilità oltre la soglia',
    tails: 'Probabilità lontano dalla media',
    mean: 'Media',
    densityTip: (x, y) => `x = ${IT.num(x, 2)}, densità ${IT.num(y, 3)}`,
    readout: (key, f) => {
      const bound = f.inequality === 'markov' ? `limite di Markov 1/a = ${IT.num(f.bound, 3)}` : `limite di Chebyshev 1/k² = ${IT.num(f.bound, 3)}`;
      const exact = f.inequality === 'markov' ? `P(X ≥ ${IT.plain(f.threshold)})` : `P(|X - 1| ≥ ${IT.num(f.threshold, 3)})`;
      return `${exact} = ${IT.sig(f.exact, 3)}; ${bound}: ${timesIt(f.bound, f.exact)}.`;
    },
    tailsTitle: { markov: 'Il limite di Markov e la probabilità vera, al crescere della soglia (media 1)', chebyshev: 'Il limite di Chebyshev e la probabilità vera, al crescere della soglia' },
    bound: { markov: 'Limite di Markov, 1/a', chebyshev: 'Limite di Chebyshev, 1/k²' },
    level: { markov: (v) => `a = ${IT.num(v, 2)}`, chebyshev: (v) => `k = ${IT.num(v, 2)}` },
    tailsNote: 'Scala logaritmica. Dove una linea si interrompe la probabilità è zero: la uniforme, per esempio, finisce in 2.',
    after: [
      `La distanza dal limite dipende dalle code. A 5 deviazioni standard dalla media, Chebyshev dà 1/25: con la normale è ${IT.int(hw.chebyshevBound(5) / hw.densityBeyond(hw.DENSITIES.normal, 5 * Math.sqrt(hw.DENSITIES.normal.variance)))} volte la probabilità vera, con la Pareto, che ha code pesanti, ${IT.num(hw.chebyshevBound(5) / hw.densityBeyond(hw.DENSITIES.pareto, 5 * Math.sqrt(hw.DENSITIES.pareto.variance)), 1)}. Un limite che vale anche per le code pesanti non può essere stretto con quelle leggere.`,
    ],
  },
  tighter: {
    intro: [
      `Chi sa di più può promettere di più. Tre informazioni in più, tre limiti più stretti: guardare da un lato solo, conoscere la funzione generatrice dei momenti, sapere che la densità ha un solo picco.`,
    ],
    cantelli: {
      statement: 'Teorema (Cantelli, 1928). Da un lato solo, P(X - μ ≥ kσ) ≤ 1/(1 + k²) per ogni k > 0.',
      proof: [`Sia Y = X - μ. Per ogni u ≥ 0, se Y ≥ ε allora Y + u ≥ ε + u > 0 e quindi (Y + u)² ≥ (ε + u)². Markov su (Y + u)² dà P(Y ≥ ε) ≤ E(Y + u)²/(ε + u)² = (σ² + u²)/(ε + u)². Il limite vale per ogni u: conviene il più piccolo, che si trova in u = σ²/ε e vale σ²/(σ² + ε²). Con ε = kσ è 1/(1 + k²).`],
    },
    chernoff: {
      statement: 'Teorema (Chernoff, 1952). Per ogni s > 0, P(X ≥ a) ≤ e^(-sa) E e^(sX). Per la normale, P(X - μ ≥ kσ) ≤ e^(-k²/2).',
      proof: [`X ≥ a equivale a e^(sX) ≥ e^(sa), ed e^(sX) è positiva: è di nuovo Markov. Si sceglie poi il migliore s. Per la normale standard E e^(sZ) = e^(s²/2), quindi il limite è e^(s²/2 - sk), minimo in s = k. Scende in modo esponenziale, non come una potenza.`],
    },
    gauss: {
      statement: 'Teorema (Gauss, 1823). Se la densità ha un solo picco, in ν, e τ² = E(X - ν)², allora P(|X - ν| ≥ kτ) ≤ 4/(9k²).',
      proof: [
        `Una densità con un solo picco in ν è una mescolanza di densità uniformi su intervalli che hanno ν come estremo: X - ν = U·Y, con U uniforme su (0; 1) indipendente da Y. Dato Y = y, la probabilità che |U y| superi a è 1 - a/|y| se |y| > a, altrimenti 0. Per ogni y > 0 vale (1 - a/y)^+ ≤ 4y²/(27a²), con l'uguaglianza in y = 3a/2, dove (y - a)/y³ è massimo. Prendendo la media, P(|X - ν| ≥ a) ≤ 4 E Y²/(27a²); ma τ² = E U² E Y² = E Y²/3, e resta 4τ²/(9a²).`,
        `Vysochanskij e Petunin (1980) hanno portato lo stesso 4/(9k²) agli scarti dalla media, per k ≥ √(8/3), circa ${IT.num(Math.sqrt(8 / 3), 2)}. È la regola dei tre sigma senza la normale: oltre 3 deviazioni standard c'è al più ${theIt('il', IT.pct1(hw.unimodalBound(3)))}, se il picco è uno solo.`,
      ],
    },
    names: { chebyshev: 'Chebyshev, due lati', unimodal: 'Un solo picco, due lati', normalTwo: 'Normale esatta, due lati', cantelli: 'Cantelli, un lato', chernoff: 'Chernoff per la normale, un lato', normalOne: 'Normale esatta, un lato' },
    title: 'La probabilità a k deviazioni standard: limiti e legge normale',
    note: 'Scala logaritmica. Le linee tratteggiate sono le probabilità esatte della legge normale, quelle continue i limiti.',
    tableTitle: 'Gli stessi valori a 1, 2, 3, 4 e 5 deviazioni standard',
    neededTitle: 'Quante deviazioni standard servono per promettere al più α',
    alpha: 'α',
    after: [
      `Per promettere al più l'1% Chebyshev chiede ${IT.num(Math.sqrt(1 / 0.01), 1)} deviazioni standard, un solo picco ${IT.num(2 / (3 * Math.sqrt(0.01)), 1)}, la normale ${IT.num(hw.normalQuantile(0.995), 1)}. Chi promette di più chiede di più: che il picco sia uno solo, o addirittura che la legge sia normale. Se l'ipotesi è falsa la promessa non vale più.`,
    ],
  },
  alarm: {
    intro: [
      `Le disuguaglianze al lavoro. Si vuole un allarme sulle scansioni SSH della 1.7 che suoni, quando tutto è normale, al più in una certa quota di giorni. Sette regole, da quella che assume meno a quella che assume di più, imparano la soglia su un periodo; i giorni successivi dicono se la promessa è stata mantenuta.`,
    ],
    thresholds: `m e s: media e deviazione standard dei giorni imparati;   α: la quota di allarmi promessa

Markov            m/α
Chebyshev         m + s/√α
Cantelli          m + s √(1/α - 1)
un solo picco     m + 2s/(3√α)
normale           m + z s,          z = quantile 1 - α della normale
lognormale        come la normale, sui logaritmi dei conteggi
quantile          il valore che i giorni imparati hanno superato nella quota α`,
    training: { first: 'Il primo anno', all: 'Tutti i due anni' },
    title: (f) => `Scansioni al giorno e soglie, con al più ${IT.pctPlain(f.alpha)} di falsi allarmi promessi`,
    learnt: 'Giorni imparati',
    later: 'Giorni successivi',
    rules: { markov: 'Markov', chebyshev: 'Chebyshev', cantelli: 'Cantelli', unimodal: 'Un solo picco', normal: 'Normale', lognormal: 'Lognormale', quantile: 'Quantile' },
    needs: { markov: 'solo la media', chebyshev: 'media e varianza', cantelli: 'media e varianza', unimodal: 'media, varianza, un solo picco', normal: 'che la legge sia normale', lognormal: 'che i logaritmi siano normali', quantile: 'che il futuro sia come il passato' },
    dayTip: (date, x, above, total) => `${dateIt(date)}: ${IT.int(x)} indirizzi; sopra ${above === 1 ? 'una soglia' : `${above} soglie`} su ${total}`,
    tableTitle: (f) => `Le soglie, imparate su ${IT.int(f.days)} giorni`,
    cols: { rule: 'Regola', needs: 'Che cosa chiede', threshold: 'Soglia', learnt: (n) => `Allarmi nei ${IT.int(n)} giorni imparati`, later: (n) => (n ? `Allarmi nei ${IT.int(n)} successivi` : 'Allarmi dopo') },
    count: (k, n) => `${IT.int(k)} (${IT.pct1(k / n)})`,
    readout: (f) => {
      const row = (rule) => f.rows.find((r) => r.rule === rule);
      const after = f.laterDays ? ` Nei ${IT.int(f.laterDays)} giorni successivi gli allarmi sono ${IT.int(row('chebyshev').later)} con Chebyshev, ${IT.int(row('lognormal').later)} con la lognormale e ${IT.int(row('quantile').later)} con il quantile; ${theIt('il', IT.pctPlain(f.alpha))} sarebbero ${IT.num(f.alpha * f.laterDays, 0)}.` : '';
      return `Markov chiede ${IT.int(row('markov').threshold)} indirizzi, ${IT.num(row('markov').threshold / f.mean, 0)} volte la media; Chebyshev ${IT.int(row('chebyshev').threshold)}; il quantile ${IT.int(row('quantile').threshold)}.${after}`;
    },
    after: [
      `Sui giorni imparati Markov, Chebyshev e Cantelli mantengono la promessa sempre, per costruzione: sono le disuguaglianze applicate alla legge empirica di quei giorni, con s diviso per n. Sul futuro la promessa vale se il futuro segue la stessa legge. Nel secondo anno non è così: i giorni alti sono di più, e con α = ${IT.pctPlain(hw.ALARM_DEFAULT.alpha)} la soglia lognormale e quella del quantile suonano ${IT.int(laterAlarms('lognormal'))} e ${IT.int(laterAlarms('quantile'))} volte invece delle ${IT.num(hw.ALARM_DEFAULT.alpha * openingAlarm().laterDays, 0)} promesse.`,
      `Il prezzo della prudenza è nella colonna delle soglie: con Markov serve un giorno con 1/α volte gli indirizzi di quello medio prima che qualcuno se ne accorga. In pratica si usa una soglia stretta, ricalcolata spesso, oppure si cerca un modello che segua il livello, come l'OU della 1.7.`,
    ],
  },
  checks: {
    intro: 'Ogni calcolo di questa pagina è confrontato con un riferimento indipendente: i due generatori con il loro codice C; le simulazioni con una riscrittura degli stessi algoritmi in Python; i momenti, gli errori e le distanze con mpmath, a 40 cifre, partendo da altre formule; le stime e i test con NumPy e SciPy; i p-value di Kolmogorov e Smirnov con il determinante di Steck, calcolato con 600 cifre, perché SciPy si ferma a sei; le leggi discrete con le frazioni esatte. Le verifiche si rifanno ora, nel vostro browser.',
    summary: (ok, total) => `${ok} verifiche superate su ${total}`,
    details: (n) => `Le ${n} verifiche, una per una`,
    cols: { check: 'Verifica', expected: 'Atteso', actual: 'Ottenuto', result: 'Esito' },
    groups: { generator: 'Il generatore', processes: 'I processi (1.1-1.4)', error: 'L\'errore dei passi (1.5)', estimates: 'Le stime e le due serie (1.6-1.7)', limit: 'Dalla multinomiale alla Poisson (2)', inequalities: 'Le disuguaglianze (3)', laws: 'Le leggi dei test' },
    ok: 'superata',
    failed: 'fallita',
  },
  tests: {
    intro: [
      `I test di ipotesi della pagina, al livello ${theIt('del', IT.pctPlain(hw.SIGNIFICANCE))}. L'ultima colonna dice che cosa aspettarsi. "Accettare": l'ipotesi è vera per costruzione, e un rifiuto è un errore di prima specie, che capita 1 volta su ${IT.int(1 / hw.SIGNIFICANCE)}. "Rifiutare": è falsa per costruzione. Per la multinomiale con ${IT.int(hw.SAMPLE_TRIALS[2])} prove o più l'ipotesi è falsa, ma di così poco che ${IT.int(hw.VECTORS)} coppie di conteggi non bastano a vederlo: anche lì l'esito atteso è "accettare". "Dipende dai dati": nessuno sa quale sia la risposta giusta, ed è la domanda che si sta facendo.`,
      `Dove lo stesso test si ripete tante volte, al posto del p-value c'è la quota di rifiuti: se l'ipotesi è vera deve stare vicino ${theIt('al', IT.pctPlain(hw.SIGNIFICANCE))}.`,
    ],
    cols: { subject: 'Che cosa', hypothesis: 'Ipotesi nulla', statistic: 'Statistica', p: 'p-value', verdict: `Al ${IT.pctPlain(hw.SIGNIFICANCE)}`, expected: 'Atteso' },
    rows: {
      gbmEnd: { subject: 'GBM, i valori finali (1.2)', hypothesis: 'seguono la lognormale esatta' },
      gbmNoise: { subject: 'GBM, il rumore della prima traiettoria (1.2)', hypothesis: 'segue la normale N(0, 1)' },
      gbmBox: { subject: 'GBM, lo stesso rumore (1.2)', hypothesis: 'nessuna correlazione, fino a 10 passi di distanza' },
      ouEnd: { subject: 'OU, i valori finali (1.3)', hypothesis: 'seguono la normale esatta' },
      ouNoise: { subject: 'OU, il rumore della prima traiettoria (1.3)', hypothesis: 'segue la normale N(0, 1)' },
      ouBox: { subject: 'OU, lo stesso rumore (1.3)', hypothesis: 'nessuna correlazione, fino a 10 passi di distanza' },
      gbmMany: { subject: 'GBM, i valori finali, ripetuto (1.4)', hypothesis: 'seguono la lognormale esatta' },
      ouMany: { subject: 'OU, i valori finali, ripetuto (1.4)', hypothesis: 'seguono la normale esatta' },
      scansWalk: { subject: 'Scansioni SSH (1.7)', hypothesis: 'b = 1: nessun ritorno a un livello' },
      scansBox: { subject: 'Scansioni SSH, le variazioni (1.7)', hypothesis: 'incorrelate, fino a 10 giorni' },
      scansSquares: { subject: 'Scansioni SSH, le variazioni al quadrato (1.7)', hypothesis: 'incorrelate, fino a 10 giorni' },
      etherWalk: { subject: 'Ethereum (1.7)', hypothesis: 'b = 1: nessun ritorno a un livello' },
      etherBox: { subject: 'Ethereum, le variazioni (1.7)', hypothesis: 'incorrelate, fino a 10 giorni' },
      etherSquares: { subject: 'Ethereum, le variazioni al quadrato (1.7)', hypothesis: 'incorrelate, fino a 10 giorni' },
      limit: (n) => ({ subject: `Multinomiale con ${IT.int(n)} prove, ripetuto (2.4)`, hypothesis: 'le coppie di conteggi sono due Poisson indipendenti' }),
    },
    statistic: { D: (v) => `D = ${v}`, Q: (v, df) => `Q = ${v}, χ²(${df})`, t: (v) => `t = ${v}` },
    many: (n) => `${IT.int(n)} ripetizioni`,
    share: (v) => `rifiutata ${theIt('nel', IT.pct1(v))} dei casi`,
    verdicts: { reject: 'rifiutata', accept: 'non rifiutata' },
    expected: { accept: 'accettare', reject: 'rifiutare', depends: 'dipende dai dati' },
    pending: 'Le righe dei test ancora in calcolo arrivano appena pronte.',
    after: [
      `La prova che la simulazione è giusta non sta nei p-value singoli, ma nelle quote delle righe ripetute. Le ipotesi sulle serie vere restano aperte anche quando non sono rifiutate, come dice la 1.7.`,
    ],
  },
  history: {
    intro: ['In rosso le tappe che la consegna nomina direttamente; le altre sono il contesto.'],
    items: [
      { year: '1713', title: 'Jakob Bernoulli: la legge dei grandi numeri', text: 'Nell\'"Ars conjectandi", pubblicata postuma, dimostra che la frequenza relativa si avvicina alla probabilità. Con Chebyshev, un secolo e mezzo dopo, la stessa legge starà in una riga.' },
      { year: '1823', title: 'Gauss: un solo picco', text: 'Nella "Theoria combinationis observationum", scritta per giustificare i minimi quadrati, dimostra il limite 4/(9k²) per gli errori con un solo picco: la disuguaglianza della 3.5.' },
      { year: '1837', title: 'Poisson: la legge degli eventi rari', task: true, text: 'Nelle "Recherches sur la probabilité des jugements" ottiene la sua legge come limite della binomiale con molte prove e probabilità piccola: la parte 2 con un tipo solo.' },
      { year: '1853-1867', title: 'Bienaymé e Chebyshev', task: true, text: 'Bienaymé dimostra la disuguaglianza nel 1853, in una nota sui minimi quadrati; Chebyshev la ritrova nel 1867, e nel 1874 riconosce la precedenza di Bienaymé. Quella sulla sola media porta il nome di Andrej Markov, allievo di Chebyshev, ma era già nei lavori del maestro.' },
      { year: '1900', title: 'Bachelier: i prezzi come moto casuale', text: 'Nella sua tesi, "Théorie de la spéculation", descrive i prezzi della borsa di Parigi con un moto browniano, cinque anni prima di Einstein. Il suo prezzo può diventare negativo: il moltiplicativo della 1.2 arriverà dopo.' },
      { year: '1905-1908', title: 'Einstein e Langevin', text: 'Einstein spiega il moto browniano con gli urti delle molecole, e predice quanto si allontana una particella: il quadrato della distanza cresce come il tempo. Nel 1908 Langevin scrive l\'equazione con l\'attrito, la stessa della 1.3 per la velocità.' },
      { year: '1923', title: 'Wiener: il processo, matematicamente', text: 'Costruisce il moto browniano come una legge sulle funzioni continue: quello della 1.1, che oggi porta il suo nome.' },
      { year: '1928', title: 'Cantelli: da un lato solo', text: 'Presenta al Congresso dei matematici di Bologna la disuguaglianza per gli scarti in una direzione, la prima della 3.5.' },
      { year: '1930', title: 'Uhlenbeck e Ornstein', task: true, text: 'Risolvono l\'equazione di Langevin per la velocità di una particella: normale in ogni istante, con memoria che svanisce in modo esponenziale. È il processo della 1.3.' },
      { year: '1931', title: 'Gibrat: le crescite proporzionali', text: 'Le imprese crescono di percentuali casuali indipendenti dalla loro dimensione, quindi la loro grandezza diventa lognormale: lo stesso meccanismo moltiplicativo della 1.2.' },
      { year: '1944-1951', title: 'Itô: il calcolo con il caso', text: 'Definisce l\'integrale rispetto al moto browniano e la regola (dW)² = dt, che nella 1.2 fa crescere la traiettoria tipica al tasso μ - σ²/2.' },
      { year: '1951', title: 'Donsker: il limite per la traiettoria intera', text: 'La passeggiata aleatoria, riscalata, diventa moto browniano come traiettoria intera, non solo istante per istante: il teorema che la 1.1 cita.' },
      { year: '1952', title: 'Chernoff: limiti esponenziali', text: 'Markov applicato a e^(sX), con il migliore s, dà limiti che scendono in modo esponenziale: gli strumenti con cui oggi si dimostrano le garanzie degli algoritmi casuali.' },
      { year: '1955-1974', title: 'Maruyama e Milstein: simulare le equazioni', text: 'Maruyama dimostra che la simulazione a passi converge alla soluzione; Milstein, nel 1974, aggiunge il termine che porta l\'errore dall\'ordine 1/2 all\'ordine 1.' },
      { year: '1959-1973', title: 'Osborne, Samuelson, Black, Scholes e Merton', task: true, text: 'Osborne e Samuelson descrivono i prezzi con il moto browniano geometrico; nel 1973 Black, Scholes e Merton ne ricavano il prezzo delle opzioni. Le loro formule usano una volatilità costante, l\'ipotesi che la 1.7 mette in dubbio.' },
      { year: '1960-1984', title: 'Quanto è vicina la Poisson', text: 'Le Cam dimostra il limite Λ²/n nel 1960, McDonald studia la multinomiale nel 1980, Barbour e Hall trovano nel 1984 la costante (1 - e^(-Λ))Λ: i limiti della 2.3.' },
      { year: '1977', title: 'Vasicek: i tassi di interesse', text: 'Usa il processo di Ornstein-Uhlenbeck per i tassi di interesse, che tendono a tornare a un livello normale. Come tutti i processi della 1.3, può diventare negativo.' },
      { year: '1979-2010', title: 'Dickey e Fuller: il test della passeggiata', text: 'Trovano la legge della statistica t quando non c\'è ritorno, diversa da quella di Student. MacKinnon, nel 2010, ne pubblica le soglie con più decimali, quelle usate nella 1.6.' },
      { year: '1980', title: 'Vysochanskij e Petunin: la regola dei tre sigma', text: 'Estendono agli scarti dalla media il limite di Gauss, che valeva attorno al picco. Con un picco solo, oltre 3 deviazioni standard c\'è meno del 5%.' },
    ],
    after: [
      'Tre secoli, due idee. Una è una somma di piccoli passi casuali, che diventa moto browniano, poi prezzi e velocità. L\'altra è la risposta più prudente possibile quando della legge si conoscono solo uno o due numeri.',
    ],
  },
  conclusion: {
    paras: ({ gbm, ou, samples, checks, scans, ether, alarms }) => {
      const row = (rule) => alarms.rows.find((r) => r.rule === rule);
      const [few, many] = [samples.rows[0], samples.rows[2]];
      return [
        `Il ciclo dell'Homework #9 è rimasto lo stesso: è cambiata solo la riga dell'incremento. Con un incremento proporzionale al valore nasce il moto browniano geometrico; con uno che richiama verso un livello, il processo di Ornstein-Uhlenbeck. I passi usati sono esatti, e la 1.4 lo mette alla prova contando quante volte il test rifiuta.`,
        `Le traiettorie sono diverse in tutto ciò che conta. Al tempo ${IT.plain(hw.HORIZON)} la varianza del GBM è ${IT.sig(hw.GBM.variance(hw.HORIZON, gbm.sim.params), 3)} e continua a crescere; quella dell'OU è ${IT.sig(hw.OU.variance(hw.HORIZON, ou.sim.params), 3)} e si è già fermata. Il GBM ricorda ogni scossone, l'OU ne dimentica metà ogni ${IT.sig(hw.halfLife(ou.sim.params.theta), 2)} unità di tempo. Una traiettoria sola basta a distinguerli, se è abbastanza lunga: le scansioni SSH ritornano al loro livello (t = ${IT.num(scans.t, 2)}), per il prezzo di Ethereum il test non vede un ritorno (t = ${IT.num(ether.t, 2)}, soglia ${IT.num(ether.critical, 2)}).`,
        `Con tipi rari e tante prove la multinomiale diventa un prodotto di Poisson indipendenti, e la distanza scende come 1/n. Con ${IT.int(few.n)} prove il test distingue le due leggi ${theIt('nel', IT.pct1(few.rejected))} dei campioni, con ${IT.int(many.n)} ${theIt('nel', IT.pct1(many.rejected))}, come se fossero la stessa.`,
        `Markov e Chebyshev si dimostrano in due righe, valgono per ogni legge discreta, continua o mista, e non si possono migliorare senza sapere di più. La prova sul campo ha mostrato il loro prezzo e il loro valore: sul secondo anno di scansioni la soglia di Chebyshev ha dato ${IT.int(row('chebyshev').later)} allarmi, quella imparata dal passato ${IT.int(row('quantile').later)} invece dei ${IT.num(alarms.alpha * alarms.laterDays, 0)} promessi.`,
        `Le ${IT.int(checks.total)} verifiche contro riferimenti indipendenti sono ${checks.ok === checks.total ? 'tutte superate' : `superate in ${IT.int(checks.ok)} casi`}.`,
      ];
    },
  },
  download: {
    title: 'Scarica il codice',
    text: 'Il programma completo in HTML, CSS e JavaScript, senza dipendenze, in italiano e in inglese: dopo aver estratto l\'archivio si apre con un doppio clic su index.html, anche offline. Con node homework10.js stampa nel terminale le verifiche e i numeri delle tre parti; le opzioni per cambiare le simulazioni sono nel README.',
    contents: 'Contenuto: index.html, style.css, homework10.js (calcoli, grafici e riga di comando), app.js (interfaccia e testi), README.txt.',
    zip: 'Scarica homework10',
    online: 'Apri il programma online',
  },
  standalone: {
    subtitle: 'Moto browniano geometrico e Ornstein-Uhlenbeck, dalla multinomiale alla Poisson, Markov e Chebyshev',
    course: 'Statistics, laurea magistrale in Cybersecurity, Sapienza Università di Roma',
    online: 'Versione online',
  },
};

// ---------------------------------------------------------------------------
// ENGLISH
// ---------------------------------------------------------------------------

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** A date of the series in words: 9 December 2026. */
const dateEn = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_EN[m - 1]} ${y}`;
};
const EN = { ...formatters('.', ',', 'n/a', '×'), when: shortDate(MONTHS_EN) };
const verdictEn = (p) => (p < hw.SIGNIFICANCE ? 'hypothesis rejected' : 'hypothesis not rejected');
/** What to say when a test rejects a hypothesis that is true by construction. */
const unluckyEn = (p) => (p < hw.SIGNIFICANCE ? ` Here the test rejects a hypothesis that is true by construction: at the ${EN.pctPlain(hw.SIGNIFICANCE)} level it happens once in ${EN.int(1 / hw.SIGNIFICANCE)}, and 1.4 counts whether it really happens that rarely.` : '');
const timesEn = (bound, exact) => (exact > 0 ? `${EN.num(bound / exact, 1)} times the true probability` : 'but the true probability is zero');

const en = {
  fmt: EN,
  guides: GUIDES,
  original: ORIGINAL,
  ui: {
    index: 'Contents',
    indexTitle: 'Homework contents',
    close: 'Close',
    backToTop: 'Back to top',
    computing: 'Computing...',
    language: 'Language',
    error: (message) => `The computation did not succeed: ${message}`,
  },
  axes: { time: 't' },
  sections: {
    assignment: '0. The assignment',
    processes: '1. Geometric Brownian motion and Ornstein-Uhlenbeck',
    bridge: '1.1 From the previous simulation to Brownian motion',
    gbm: '1.2 Geometric Brownian motion',
    ou: '1.3 The Ornstein-Uhlenbeck process',
    compare: '1.4 The trajectories side by side',
    tryPair: 'Try it: the same noise, two processes',
    error: '1.5 How accurate the step-by-step simulation is',
    tryEuler: "Try it: Euler's step",
    recognize: '1.6 Which of the two? Telling them apart from one path',
    tryGuess: 'Try it: guess the process',
    real: '1.7 Two real series: SSH scans and the price of Ethereum',
    limit: '2. From the multinomial to the Poisson',
    statement: '2.1 The limit, proved',
    transform: '2.2 The same with the generating function',
    distance: '2.3 How close the Poisson is',
    tryLimit: 'Try it: the map of the two counts',
    samples: '2.4 The same question, asked to data',
    converse: '2.5 The converse, and an example from security',
    inequalities: "3. Markov's and Chebyshev's inequalities",
    markov: '3.1 Markov',
    chebyshev: '3.2 Chebyshev',
    equality: '3.3 When the bound is reached',
    tryMasses: 'Try it: move the masses',
    continuous: '3.4 The extension to continuous laws',
    tighter: '3.5 Tighter inequalities',
    alarm: '3.6 The threshold of an alarm',
    checks: '4. Checks',
    tests: '5. Summary of the statistical tests',
    history: '6. Historical background',
    conclusion: '7. Conclusions',
  },
  controls: {
    jumps: (n) => `Jumps per unit of time: n = ${EN.int(n)}`,
    newPaths: 'New paths',
    newNoise: 'New noise',
    paths: 'Paths',
    mu: (v) => `Mean growth μ = ${EN.plain(v)}`,
    sigma: (v) => `Volatility σ = ${EN.plain(v)}`,
    theta: (v) => `Pull θ = ${EN.plain(v)}`,
    diffusion: (v) => `Noise σ = ${EN.plain(v)}`,
    hundredSigma: (v) => `Noise σ = ${EN.plain(hw.START * v)}`,
    shock: (v) => `Push: ${v === 0 ? 'none' : EN.signed(v)}`,
    start: (v) => `Start: ${EN.plain(v)}`,
    level: (v) => `Level m: ${EN.plain(v)}`,
    shockAt: (v) => `Time of the push: ${EN.plain(v)}`,
    process: 'Process',
    steps: (n, dt) => `Steps: ${EN.int(n)} (Δt = ${EN.plain(dt)})`,
    series: 'Series',
    model: 'Model',
    trials: (n) => `Trials: n = ${EN.int(n)}`,
    map: 'The map shows',
    inequality: 'Inequality',
    law: 'Law',
    a: (v) => `Threshold a = ${EN.plain(v)}`,
    k: (v) => `Threshold at k = ${EN.plain(v)} standard deviations`,
    alpha: 'False alarms promised, at most',
    training: 'Thresholds learnt on',
  },
  assignment: {
    intro: [
      `The assignment asks three things, and the page takes them in the same order. Part 1 modifies the previous simulation so that it generates geometric Brownian motion and the Ornstein-Uhlenbeck process, and compares their trajectories. Part 2 shows that the Poisson law is the limit of the multinomial one when n grows and λ stays fixed. Part 3 proves Markov's and Chebyshev's inequalities, with the optional extension to continuous laws.`,
      `The simulation to start from is that of Homework #9, the Poisson process built with short steps; the random walk of Homework #3 is the bridge. The loop stays the same, only the increment changes.`,
      `Four sections go beyond the request: how wrong the step-by-step simulation is (1.5), how the process is recognized from a single path (1.6), what two real series say (1.7), which inequalities are tighter and what threshold they give to an alarm (3.5 and 3.6). The "Try it" boxes are meant to be used: lines, points and bars can be dragged, the charts zoom (Ctrl + wheel, two fingers, or a dragged rectangle; double click to see everything again), and the entries of the legends hide the parts of the drawing.`,
    ],
    originalTitle: 'The original text of the assignment',
    originalNote: 'As it was assigned.',
  },
  processes: {
    blocks: [
      `A process in continuous time is a quantity that changes at random while time passes. That of Homework #9 counted: it went up by 1 at every event. The two of this part move continuously, and behave in opposite ways.`,
      `Geometric Brownian motion (GBM) multiplies: at every instant it grows or falls by a random percentage, like a price. The Ornstein-Uhlenbeck process (OU) comes back: the further it is from a level, the stronger the pull towards it, like the load of a server around its normal value.`,
    ],
  },
  bridge: {
    intro: [
      `The simulation of Homework #9 built the Poisson process on a grid of steps of length Δt: at every step the count went up by 1 with probability λΔt, and otherwise stayed as it was. It is a loop: the new value is the old value plus a random increment. The walk of Homework #3 is the same loop, with increments +1 and -1. To modify the simulation means to keep the loop and change one line.`,
    ],
    loop: `the loop:                     x_(i+1) = x_i + Δx_i,   t_i = i Δt

Poisson (Homework #9)         Δx = 1 with probability λΔt, otherwise 0
random walk (Homework #3)     Δx = +√Δt or -√Δt, with probability 1/2
Brownian motion               Δx = √Δt ε
geometric Brownian motion     Δx = μ x Δt + σ x √Δt ε
Ornstein-Uhlenbeck            Δx = θ (m - x) Δt + σ √Δt ε

ε ~ N(0, 1), a new and independent value at every step`,
    scale: [
      `Why √Δt and not Δt? In a time t there are t/Δt independent steps, and their variances add up. A step of size √Δt has variance Δt, so the total has variance t, whatever Δt is. With steps of size Δt the total would have variance t Δt: refining the grid, chance would disappear. With steps of a fixed size it would grow without limit.`,
    ],
    definition: 'Definition. Brownian motion W starts from W_0 = 0, has independent increments over disjoint intervals, W_t - W_s ~ N(0, t - s) for s < t, and continuous paths.',
    limit: [
      `The walk with n steps per unit of time, divided by √n, gets there as n grows. Its value at time t adds up about nt independent signs: it has mean 0 and variance t, and by the central limit theorem (Homework #3) it tends to N(0, t). Over disjoint intervals it adds up different signs, so the increments are independent.`,
      `The same holds for the Poisson process with rate n, without its mean and divided by √n: (N_t - nt)/√n has mean 0 and variance t, and its increments are independent counts. That the whole path converges, and not only the values at finitely many times, is Donsker's theorem (1951), quoted here and not proved.`,
    ],
    names: { walk: 'Random walk, S_n/√n', poisson: 'Poisson without its mean, over √n', brownian: 'Brownian motion' },
    jumps: (n) => `n = ${EN.int(n)}`,
    tip: (name, t, v) => `${name}: t = ${EN.num(t, 3)}, value ${EN.sig(v, 4)}`,
    pathsTitle: (n) => `Three different constructions with n = ${EN.int(n)} jumps per unit of time`,
    pathsNote: `The Poisson without its mean goes down in a straight line between one event and the next, and up at every event. As n grows the three paths become of the same kind, even if they stay three different paths.`,
    distanceTitle: `How far the value at time 1 is from the normal law`,
    distanceNote: `Vertically, on a logarithmic scale, the largest distance between the exact distribution function and the normal one. With 100 times as many jumps the distance is divided by 10: it falls like 1/√n. Drag the line to change n.`,
    readout: ({ n, count, squares, walk, poisson }) =>
      `n = ${EN.int(n)}. Distance from the normal law at time 1: ${EN.sig(walk, 3)} for the walk, ${EN.sig(poisson, 3)} for the Poisson. Sum of the squares of the jumps: ${EN.plain(squares.walk)} for the walk, ${EN.num(squares.poisson, 3)} for the Poisson (${EN.int(count)} events), ${EN.num(squares.brownian, 3)} for Brownian motion.`,
    after: [
      `The sum of the squares of the steps stays close to the duration even when the steps become tiny: it is the quadratic variation. For a differentiable function it would tend to zero. The rule it gives, (dW)² = dt, is the one that changes the growth of the process in the next section.`,
    ],
  },
  trajectories: {
    middle: { gbm: 'Median', ou: 'Level m' },
    fanTitle: {
      gbm: (p) => `GBM paths from S_0 = ${EN.plain(p.start)}, with μ = ${EN.plain(p.mu)} and σ = ${EN.plain(p.sigma)}`,
      ou: (p) => `OU paths from x_0 = ${EN.plain(p.start)}, with m = ${EN.plain(p.level)}, θ = ${EN.plain(p.theta)} and σ = ${EN.plain(p.sigma)}`,
    },
    fanNote: {
      gbm: `The band holds 90% of the paths at every instant. The highest ones leave the chart: they are few, but they pull the mean up.`,
      ou: `The band holds 90% of the paths at every instant. After the first return it stops widening.`,
    },
    lawTitle: {
      gbm: (R) => `The values of ${EN.int(R)} paths and the exact lognormal density`,
      ou: (R) => `The values of ${EN.int(R)} paths and the exact normal density`,
    },
    lawNote: (T) => `At the opening the values are those at time ${EN.plain(T)}; "Play" shows them at every instant, from just after the start.`,
    band: '90% band',
    paths: (n) => `${EN.int(n)} paths`,
    mean: 'Mean',
    measured: (R) => `Mean of ${EN.int(R)} paths`,
    values: 'Simulated values',
    density: { gbm: 'Lognormal density', ou: 'Normal density' },
    time: (t) => `t = ${EN.num(t, 2)}`,
    inBand: (lo, hi) => `90% between ${lo} and ${hi}`,
    lawTip: ({ from, to, count, total, time, expected }) => `t = ${EN.num(time, 1)}, between ${EN.num(from, 1)} and ${EN.num(to, 1)}: ${EN.int(count)} paths (${EN.pct1(count / total)}); the exact law expects ${EN.pct1(expected)}`,
    endTitle: (T, R) => `At time ${EN.plain(T)}: the theory and ${EN.int(R)} paths`,
    cols: { quantity: 'Quantity', theory: 'Theory', measured: 'Simulation' },
    rows: { mean: 'Mean', median: 'Median', sd: 'Standard deviation', low: '5% quantile', high: '95% quantile', below: 'Below the starting value' },
  },
  gbm: {
    intro: [
      `A price worth 100 and one worth 1 do not move by the same euros, but often by the same percentages. GBM is this idea: at every instant the change is proportional to the value. μ is the mean growth, σ the volatility, the size of the swings in proportion to the value.`,
    ],
    theorem: 'Theorem. The equation dS = μ S dt + σ S dW, with S_0 > 0, has the solution S_t = S_0 exp((μ - σ²/2) t + σ W_t). So ln S_t is normal, with mean ln S_0 + (μ - σ²/2) t and variance σ² t: S_t is lognormal, and always positive.',
    proof: `from the grid, with t/Δt steps:
  S_(i+1) = S_i (1 + u_i),   u_i = μ Δt + σ √Δt ε_i
  ln S_(i+1) - ln S_i = ln(1 + u_i) = u_i - u_i²/2 + ...
                      = μ Δt + σ √Δt ε_i - (σ²/2) Δt ε_i² + (order Δt^(3/2))
  adding the steps up:   Σ √Δt ε_i = W_t,     Σ Δt ε_i² → t
  ln S_t - ln S_0   →   (μ - σ²/2) t + σ W_t

with Itô's formula, applied to ln S:
  d(ln S) = dS/S - (1/2) (dS)²/S²,   (dS)² = σ² S² dt
          = (μ - σ²/2) dt + σ dW

the moments, from E[e^(σ W_t)] = e^(σ² t/2):
  mean      E S_t = S_0 e^(μt)
  median    S_0 e^((μ - σ²/2) t)
  variance  S_0² e^(2μt) (e^(σ² t) - 1)`,
    proofNotes: [
      `The step that matters is u²/2. In a differentiable function the squares of the increments vanish; here u² contains σ² Δt ε², of the same order as Δt, and ε² is 1 on average. By the law of large numbers those terms add up to σ² t: the growth of the typical path is μ - σ²/2, not μ. The rest does vanish, because t/Δt terms of order Δt^(3/2) add up to order √Δt.`,
      `The solution also says how to simulate it: S(t + Δt) = S(t) exp((μ - σ²/2) Δt + σ √Δt ε). This step is exact, whatever Δt is, and it is the one used here. How wrong the loop of 1.1 is, instead, is measured in 1.5.`,
    ],
    readout: (p, f) =>
      `At time ${EN.plain(f.T)}, over ${EN.int(f.R)} paths: mean ${EN.num(f.end.mean, 1)} (exact ${EN.num(hw.GBM.mean(f.T, p), 1)}), median ${EN.num(f.end.median, 1)} (exact ${EN.num(hw.GBM.median(f.T, p), 1)}). Against the exact lognormal law the Kolmogorov-Smirnov test gives D = ${EN.num(f.ks.D, 4)}, p = ${EN.p(f.ks.p, f.ks.log10p)}: ${verdictEn(f.ks.p)}.${unluckyEn(f.ks.p)}`,
    after: (p) => {
      const g = hw.growthRate(p);
      const below = hw.belowStart('gbm', hw.HORIZON, p);
      const numbers = `With these values μ - σ²/2 = ${EN.plain(Number(g.toFixed(6)))}`;
      let words = `${numbers}: the mean and the median both grow, the mean faster.`;
      if (g < 0 && p.mu > 0) words = `${numbers}, negative, while μ is positive: the mean grows and the typical path falls. The two go together because a few very high paths are enough to pull the mean up.`;
      else if (g < 0) words = `${numbers}: the typical path falls, and faster than the mean.`;
      else if (g === 0) words = `${numbers}: the median stays at the starting value.`;
      return [`${words} At time ${EN.plain(hw.HORIZON)} the probability of being below the starting value is ${EN.pct1(below)}.`];
    },
  },
  ou: {
    intro: [
      `Here deviations do not add up: the further X is from the level m, the stronger the pull. θ is the strength of the pull, σ the size of the noise. The model was born in 1930 for the speed of a particle in a fluid; today it describes interest rates, latencies, loads, any measure that moves around its normal value.`,
    ],
    theorem: 'Theorem. The equation dX = θ (m - X) dt + σ dW, with θ > 0, has the solution X_t = m + (x_0 - m) e^(-θt) + σ ∫_0^t e^(-θ(t-s)) dW_s. X_t is normal, with mean m + (x_0 - m) e^(-θt) and variance σ² (1 - e^(-2θt))/(2θ); as t → ∞ its law tends to N(m, σ²/(2θ)).',
    proof: `the integrating factor, Y_t = e^(θt) (X_t - m):
  dY = θ e^(θt) (X - m) dt + e^(θt) dX
     = θ e^(θt) (X - m) dt + θ e^(θt) (m - X) dt + σ e^(θt) dW
     = σ e^(θt) dW
  Y_t = Y_0 + σ ∫_0^t e^(θs) dW_s,   then divide by e^(θt)

the law: the integral is the limit of sums of independent normal values
  Σ e^(-θ(t - s_i)) (W_(i+1) - W_i),   each with variance e^(-2θ(t - s_i)) Δs
  Var X_t = σ² ∫_0^t e^(-2θ(t-s)) ds = σ² (1 - e^(-2θt)) / (2θ)
  Cov(X_s, X_t) = e^(-θ(t-s)) Var X_s      for s ≤ t

the exact step, with a = e^(-θ Δt):
  X(t + Δt) = m + a (X(t) - m) + √(σ² (1 - a²) / (2θ)) ε`,
    proofNotes: [
      `dY has no correction like that of 1.2: e^(θt) is not random, so there is no product of two random increments. The two terms with θ cancel, and only the noise is left.`,
      `The variance stops because two forces balance: the noise adds σ² per unit of time, the pull takes away 2θ times the variance. The balance point is σ²/(2θ). A deviation, large or small, always halves in the same time, ln 2/θ.`,
    ],
    readout: (p, f) =>
      `At time ${EN.plain(f.T)}, over ${EN.int(f.R)} paths: mean ${EN.num(f.end.mean, 2)} (exact ${EN.num(hw.OU.mean(f.T, p), 2)}), standard deviation ${EN.num(f.end.sd, 2)} (exact ${EN.num(Math.sqrt(hw.OU.variance(f.T, p)), 2)}). Against the exact normal law the Kolmogorov-Smirnov test gives D = ${EN.num(f.ks.D, 4)}, p = ${EN.p(f.ks.p, f.ks.log10p)}: ${verdictEn(f.ks.p)}.${unluckyEn(f.ks.p)}`,
    after: (p) => [
      `With θ = ${EN.plain(p.theta)} a deviation halves in ${EN.sig(hw.halfLife(p.theta), 3)} units of time, and the standard deviation settles at σ/√(2θ) = ${EN.sig(hw.stationarySd(p), 3)}.`,
      `On a grid the process is an autoregression of order 1: the new deviation is a fraction a = e^(-θΔt) of the old one, plus independent noise. 1.6 uses this form to estimate the parameters.`,
    ],
  },
  compare: {
    names: { gbm: 'Geometric Brownian', ou: 'Ornstein-Uhlenbeck' },
    intro: [
      `The differences come almost all from two terms of the equation, the noise and the pull. In GBM the noise is proportional to the value and nobody corrects the deviations; in OU the noise is constant and every deviation is reabsorbed.`,
    ],
    cols: ['What', 'Geometric Brownian', 'Ornstein-Uhlenbeck'],
    rows: [
      ['Noise', 'multiplicative, σ S dW: grows with the value', 'additive, σ dW: always the same'],
      ['Possible values', 'only positive', 'negative too'],
      ['Law at time t', 'lognormal, with a long tail on the right', 'normal, symmetric'],
      ['Mean', 'S_0 e^(μt), exponential', 'm + (x_0 - m) e^(-θt), tends to m'],
      ['Typical path', 'grows or falls at the rate μ - σ²/2', 'moves around m'],
      ['Variance', 'S_0² e^(2μt) (e^(σ²t) - 1), without limit if 2μ + σ² > 0', 'σ² (1 - e^(-2θt))/(2θ), stops at σ²/(2θ)'],
      ['Stationary law', 'none', 'N(m, σ²/(2θ))'],
      ['Effect of a push', 'stays for ever, in the same proportion', 'fades like e^(-θt)'],
      ['Correlation between s and t', '√(s/t) for ln S: slow', 'about e^(-θ(t-s)): fast'],
      ['What is hard to estimate', 'the growth μ', 'the pull θ'],
      ['What an anomaly is', 'a change that is too large', 'a level too far from m'],
    ],
    reading: [`The two charts measure the rows that matter most, variance and memory, on the paths of 1.2 and 1.3 with the parameters chosen there.`],
    plain: 'Brownian without multiplication, (σ S_0)² t',
    dots: 'Measured on the paths',
    varianceTitle: 'The variance between the paths as time passes',
    varianceNote: `Logarithmic scale. At the start the two curves go up together, because the noise is similar; then one goes on and the other stops.`,
    memoryTitle: 'The memory: correlation between the value at time 2 and the later ones',
    memoryNote: 'For GBM the correlation is that of the logarithms.',
    lag: (v) => `After ${EN.num(v, 1)}`,
    readout: ({ gbm, ou }) => {
      const last = gbm.memory.exact.length - 1;
      return `At time ${EN.plain(gbm.T)} the variance is ${EN.sig(hw.GBM.variance(gbm.T, gbm.params), 3)} for GBM (measured ${EN.sig(gbm.end.variance, 3)}) and ${EN.sig(hw.OU.variance(ou.T, ou.params), 3)} for OU (measured ${EN.sig(ou.end.variance, 3)}). Between the values at times ${EN.plain(gbm.T - gbm.memory.lags[last])} and ${EN.plain(gbm.T)} the correlation is ${EN.num(gbm.memory.exact[last], 3)} for GBM, ${EN.num(ou.memory.exact[last], 3)} for OU.`;
    },
    calibration: (c) => {
      const { repetitions, paths } = hw.CALIBRATION;
      const [lo, hi] = usualShare(repetitions);
      return [`Is the simulation right? One p-value is not enough to say: if the hypothesis is true any value between 0 and 1 can come out, and once in ${EN.int(1 / hw.SIGNIFICANCE)} it is below ${EN.plain(hw.SIGNIFICANCE)}. Counting is better. Repeating the simulation ${EN.int(repetitions)} times with ${EN.int(paths)} paths, and the test every time, the rejections are ${EN.pct1(c.gbm.share)} for GBM and ${EN.pct1(c.ou.share)} for OU. The promised share is ${EN.pctPlain(hw.SIGNIFICANCE)}, and with ${EN.int(repetitions)} repetitions values between ${EN.pct1(lo)} and ${EN.pct1(hi)} are normal.`];
    },
  },
  tryPair: {
    intro: [
      `The two processes start from the same value and receive the same noise, step by step: every difference comes from the equations. Drag the horizontal lines to change the start and the level m. The "Push" slider gives both the same shove at the time you choose, and the dashed lines show what would have happened without it.`,
    ],
    title: 'The same noise in the two processes',
    calm: 'Without the push',
    level: 'Level m',
    handles: { start: (v) => `start ${EN.plain(v)}`, level: (v) => `m = ${EN.plain(v)}`, shock: (v) => `push ${EN.signed(v)}` },
    note: `The noise of OU is σ times the start, so at the beginning the two move by the same amount.`,
    lines: 'The same lines, with the sliders',
    readout: ({ push, at, end, calm, left }) => {
      if (push === 0) return `At the end: GBM ${EN.num(end.gbm, 1)}, OU ${EN.num(end.ou, 1)}. Give a push to see which one forgets it.`;
      return `A push of ${EN.signed(push)} at time ${EN.plain(at)}. At the end GBM is ${EN.num(end.gbm, 1)} instead of ${EN.num(calm.gbm, 1)}: in proportion ${EN.pct(left.gbm, 0)} of the effect is left. OU is ${EN.num(end.ou, 1)} instead of ${EN.num(calm.ou, 1)}: ${EN.pct1(left.ou)} of it is left.`;
    },
    noiseTitle: 'The noise common to the two processes',
    noiseName: 'W_t',
    leftTitle: 'How much of a push is left after a certain time',
    later: (t) => `After ${EN.num(t, 2)}`,
    after: [
      `In GBM a push multiplies the whole future by the same factor: the distance between the two lines, as a percentage, does not change any more. In OU the distance shrinks to e^(-θt) and the story is forgotten. This is why an alarm with a fixed threshold makes sense for a measure that comes back to its level, and not for one that wanders.`,
    ],
  },
  error: {
    intro: [
      `The steps used in 1.2 and 1.3 are exact because the two equations can be solved. For almost all the others only the loop of 1.1 is left, the Euler-Maruyama method, which keeps the coefficients fixed for the length of a step. Here, where the exact solution is known, we can measure how wrong it is.`,
    ],
    schemes: `dx = a(x) dt + b(x) dW

Euler-Maruyama:    x_(i+1) = x_i + a(x_i) Δt + b(x_i) ΔW_i
Milstein:          the same, plus  (1/2) b(x_i) b'(x_i) (ΔW_i² - Δt)

GBM:   a = μ x,         b = σ x,    b b' = σ² x
OU:    a = θ (m - x),   b = σ,      b b' = 0:  the two methods are the same`,
    definition: [
      `The strong error compares the paths: the exact solution X_T and the step-by-step one Y_n use the same Brownian motion, and we measure e(n) = √(E (X_T - Y_n)²). The method has order p if e(n) falls like Δt^p: doubling the steps divides the error by 2^p.`,
    ],
    orders: `Euler on GBM with S_0 = 1, T = 1, Δt = 1/n: every step multiplies by a factor
independent of the others, so the means are powers and the error is exact:
  E S²  = e^(2μ + σ²)
  E S Y = (e^(μΔt) (1 + μΔt + σ²Δt))^n
  E Y²  = ((1 + μΔt)² + σ²Δt)^n
  e(n)² = E S² - 2 E S Y + E Y²`,
    proof: [
      `Where the order comes from. During a step the coefficient b(x) changes, and Euler ignores it: the main error of a step is b b' (ΔW² - Δt)/2, with mean 0 and a standard deviation proportional to Δt. The errors of the steps are uncorrelated, so the variances add up: n steps give n Δt² = T Δt, and the root is √Δt. The order is 1/2.`,
      `Milstein adds that very term: what is left is of order Δt^(3/2) per step, and the sum gives order 1. In OU the noise does not depend on x, b' = 0, the term is not there: Euler already has order 1.`,
    ],
    names: { euler: 'Euler on GBM', milstein: 'Milstein on GBM', ou: 'Euler on OU' },
    title: (p) => `The error at time 1 as the steps grow: σ = ${EN.plain(p.sigma)} for GBM, θ = ${EN.plain(p.theta)} for OU`,
    dots: 'Measured on the simulated paths',
    steps: (n) => `${EN.int(n)} steps`,
    note: 'Logarithmic axes: slope -1/2 means order 1/2, slope -1 order 1. The lines are the exact formulas, the dots the simulations.',
    tableTitle: 'Exact and measured error, step by step',
    cols: { steps: 'Steps', euler: 'Euler, GBM', milstein: 'Milstein, GBM', ou: 'Euler, OU', measured: 'measured' },
    readout: ({ euler, milstein, ou, R }) => {
      const [from, to] = hw.STRONG_STEPS.slice(-2);
      return `From ${EN.int(from)} to ${EN.int(to)} steps the error is divided by ${EN.num(euler, 3)} with Euler on GBM (√2 = ${EN.num(Math.SQRT2, 3)}), by ${EN.num(milstein, 3)} with Milstein and by ${EN.num(ou, 3)} with Euler on OU.${R ? ` The dots come from ${EN.int(R)} paths.` : ''}`;
    },
    after: [
      `If only the law of the final value matters, and not the single path, Euler on GBM has order 1 too: the random errors cancel on average (it is the weak error). In practice: the exact step when there is one; otherwise Milstein, or Euler with much shorter steps.`,
    ],
  },
  tryEuler: {
    intro: [
      `The exact path and the step-by-step one, on the same noise. With few steps Euler misses the oscillations. On OU it can be worse: if θΔt > 2 every step corrects the deviation by more than twice, and the step-by-step solution swings more and more. On GBM it can go below zero, which the true process never does.`,
    ],
    title: {
      ou: (e) => `OU: the exact solution and ${EN.int(e.steps)} steps of Euler`,
      gbm: (e) => `GBM: the exact solution and ${EN.int(e.steps)} steps of Euler`,
    },
    exact: 'Exact solution',
    scheme: 'Euler-Maruyama',
    level: 'Level m',
    zero: 'Zero',
    readout: (e) => {
      const gap = `At the end the two are ${EN.num(Math.abs(e.gap), 1)} apart; the typical error, √(E (X_T - Y_n)²), is ${EN.sig(e.expected, 3)}.`;
      if (e.process === 'gbm') return `Δt = ${EN.plain(e.dt)}. ${gap}${e.negative ? ' This step-by-step solution has gone below zero.' : ''}`;
      const product = e.theta * e.dt;
      if (!e.stable) return `Δt = ${EN.plain(e.dt)}, θΔt = ${EN.plain(product)}: ${product === 2 ? 'at the limit of stability' : 'unstable'}, the deviation does not die out. ${gap}`;
      return `Δt = ${EN.plain(e.dt)}, θΔt = ${EN.plain(product)}: stable. The variance it settles at is ${EN.sig(hw.eulerStationaryVariance(e.params, e.dt), 3)} instead of ${EN.sig(hw.stationarySd(e.params) ** 2, 3)}. ${gap}`;
    },
    after: [
      `The condition can be read in one line: at every step the mean deviation is multiplied by 1 - θΔt, and it dies out only if that factor is between -1 and 1, that is if θΔt < 2. Even when it is stable, its stationary variance is σ²/(2θ - θ²Δt), larger than the true one.`,
    ],
  },
  recognize: {
    intro: [
      `In practice the process is not known: one sees a path and has to decide. If the traffic has moved, will it come back by itself? Observed every Δt, the two processes are cases of the same model, a line with noise.`,
    ],
    model: `y_(i+1) = c + b y_i + e_i,   e_i independent, N(0, s²)

GBM, y = ln S:   b = 1,              c = (μ - σ²/2) Δt,   s² = σ² Δt
OU,  y = X:      b = e^(-θΔt) < 1,   c = m (1 - b),       s² = σ² (1 - b²)/(2θ)`,
    estimates: [
      `The least-squares line of y_(i+1) on y_i (Homework #8) estimates b and c; from there come the parameters. With normal errors it is also the maximum-likelihood estimate, given the first value.`,
    ],
    estimators: `GBM:  σ² = Var(Δy)/Δt,    growth μ - σ²/2 = (y_n - y_0)/T
      standard error:  σ/√T for the growth,  σ/√(2n) for σ
OU:   θ = -ln(b)/Δt,       m = c/(1 - b),   σ² = s² 2θ/(1 - b²)
      the estimate of b is on average about (1 + 3b)/n too low`,
    errors: [
      `The growth of GBM is hard to estimate. Its standard error, σ/√T, depends on the duration T and not on how often we look: the estimate is the slope between the first and the last point, and the points in between add nothing. With σ = ${EN.plain(hw.GBM_DEFAULT.sigma)} per year it takes ${EN.int(yearsFor(hw.GBM_DEFAULT.mu, hw.GBM_DEFAULT.sigma))} years for a growth of ${EN.pctPlain(hw.GBM_DEFAULT.mu)} to be two standard errors away from zero.`,
      `In OU it is the pull that is hard. The estimate of b is too low, so the pull looks stronger than the true one, and even a path that does not come back shows one. A test is needed.`,
    ],
    test: "Dickey and Fuller's test. Null hypothesis: b = 1, no return (GBM). Alternative: b < 1, return to a level (OU). The statistic is the t of the slope in the regression of y_(i+1) - y_i on y_i, and the test rejects when it is very negative.",
    testNotes: [
      `It looks like any t test, but it is not. If b = 1 the variable y_i is a random walk: its variance grows with i, the central limit theorem does not apply and t does not follow Student's law, but a law shifted to the left. It is found by simulation, and the page does it again here.`,
    ],
    nullTitle: (R, n) => `The t statistic on ${EN.int(R)} paths of ${EN.int(n)} steps that do not come back`,
    simulated: 'Simulations under the null hypothesis',
    normal: 'Normal law, the wrong one',
    critical: (v) => `5% threshold: ${EN.num(v, 2)}`,
    nullTip: ({ from, to, count, total, expected }) => `t between ${EN.num(from, 2)} and ${EN.num(to, 2)}: ${EN.int(count)} paths (${EN.pct1(count / total)}); the normal law would expect ${EN.pct1(expected)}`,
    nullReadout: ({ mean, critical, wrong, right }) => `On average t is ${EN.num(mean, 2)}. With the threshold of the normal law, ${EN.num(hw.normalQuantile(hw.SIGNIFICANCE), 2)}, one would see a return that is not there in ${EN.pct1(wrong)} of the cases; with the right one, ${EN.num(critical, 2)}, in ${EN.pct1(right)}.`,
    powerIntro: [
      `How often does the test notice the pull when there is one? It depends on how many times the series has had the time to come back, that is on the length of the observation in units of 1/θ.`,
    ],
    points: (n) => `${EN.int(n)} observations`,
    powerTitle: (R) => `Share of OU recognized by the test (${EN.int(R)} series per point)`,
    powerTable: 'The power of the test',
    level: '5% level',
    length: (v) => `Length ${EN.plain(v)}/θ`,
    lengthCol: 'Length, in units of 1/θ',
    after: [
      `The two curves almost coincide: ${EN.int(hw.POWER_POINTS[0])} observations are worth as much as ${EN.int(hw.POWER_POINTS[1])} over the same duration. And "not rejected" does not mean "it is a GBM": it may mean that the series is too short to see a return.`,
    ],
  },
  tryGuess: {
    intro: [
      `A GBM (its logarithm) or an OU? Half and half, drawn at random, with the same noise. Look at the path and choose; then compare your answer with that of the test. The longer the duration with respect to 1/θ, the more the return shows.`,
    ],
    levels: { easy: `Easy, length ${hw.QUIZ_LEVELS.easy}/θ`, medium: `Medium, ${hw.QUIZ_LEVELS.medium}/θ`, hard: `Hard, ${hw.QUIZ_LEVELS.hard}/θ` },
    levelLabel: 'Difficulty',
    title: (round) => `Path ${EN.int(round)}: which process made it?`,
    path: 'The path to recognize',
    step: (i) => `Step ${EN.int(i)}`,
    value: 'value',
    question: 'It is a',
    next: 'Another path',
    ask: (p) => (p.played ? `Score: you ${EN.int(p.hits)} out of ${EN.int(p.played)}, the test ${EN.int(p.testHits)} out of ${EN.int(p.played)}.` : 'Choose: the process and the answer of the test will appear here.'),
    answer: ({ truth, theta, t, critical, test, guess, score }) => {
      const truthName = truth === 'ou' ? `an Ornstein-Uhlenbeck with θ = ${EN.plain(theta)}` : 'a geometric Brownian motion';
      return `${guess === truth ? 'Right' : 'Wrong'}: it was ${truthName}. The test: t = ${EN.num(t, 2)}, ${t < critical ? 'below' : 'above'} the threshold ${EN.num(critical, 2)}, so it says ${test === 'ou' ? 'Ornstein-Uhlenbeck' : 'geometric Brownian'}${test === truth ? '' : ', and it is wrong'}. Score: you ${EN.int(score.hits)} out of ${EN.int(score.played)}, the test ${EN.int(score.testHits)} out of ${EN.int(score.played)}.`;
    },
    after: [
      `The test sees a return that is not there in 1 GBM out of ${EN.int(1 / hw.SIGNIFICANCE)}, and recognizes an OU with the power of the table above: with the hard paths it does little better than a coin. The eye is easily misled: even a walk without a pull seems to retrace its steps.`,
    ],
  },
  real: {
    names: { scans: 'SSH scans', ether: 'Price of Ethereum' },
    intro: [
      `Two daily series of ${EN.int(hw.SERIES_DAYS)} days, from ${dateEn(hw.seriesDate(0))} to ${dateEn(hw.seriesDate(hw.SERIES_DAYS - 1))}. The first counts the different IP addresses that tried port 22 (SSH) of the DShield sensors every day: the background noise of the Internet. The second is the price in dollars of Ethereum, the network of the keys of Homework #1. Of both we study the logarithms, with the day as the unit of time.`,
    ],
    sources: [
      { text: 'Scans: SANS Internet Storm Center, DShield, port 22, field "sources". Licence CC BY-NC-SA 4.0.', label: 'isc.sans.edu', href: 'https://isc.sans.edu/data/port/22' },
      { text: 'Price: Coin Metrics, Community Data, metric PriceUSD. Licence CC BY-NC 4.0.', label: 'github.com/coinmetrics', href: 'https://github.com/coinmetrics/data' },
    ],
    title: {
      scans: (model) => `Addresses per day on port 22, and the ${model === 'ou' ? 'Ornstein-Uhlenbeck' : 'geometric Brownian'} model`,
      ether: (model) => `Dollars for one ether, and the ${model === 'ou' ? 'Ornstein-Uhlenbeck' : 'geometric Brownian'} model`,
    },
    band: '95% band of the model',
    line: { ou: 'Estimated level', gbm: 'Estimated growth' },
    date: (iso) => dateEn(iso),
    inBand: (lo, hi) => `95% between ${lo} and ${hi}`,
    residualsTitle: (model) => `The residuals of the ${model === 'ou' ? 'Ornstein-Uhlenbeck' : 'geometric Brownian'} model, in standard deviations`,
    residuals: 'Residuals',
    normal: 'Normal law',
    residualTip: ({ from, to, count, total, expected }) => `Between ${EN.num(from, 2)} and ${EN.num(to, 2)}: ${EN.int(count)} days (${EN.pct1(count / total)}); the normal law expects ${EN.pct1(expected)}`,
    residualsNote: 'A residual is what the model does not foresee of the next day. If the model were right the bars would follow the curve.',
    readout: ({ key, model, inside, days, residuals }) => `${key === 'scans' ? 'Scans' : 'Ethereum'}, ${model === 'ou' ? 'Ornstein-Uhlenbeck' : 'geometric Brownian'} model: ${EN.pct1(inside)} of the ${EN.int(days)} days are in the 95% band. Residuals beyond 4 standard deviations: ${EN.int(residuals.beyond)}, against ${EN.num(residuals.expectedBeyond, 2)} expected from a normal law; kurtosis ${EN.num(residuals.kurtosis, 1)} instead of 3.`,
    tableTitle: 'The two series under the two models',
    cols: { quantity: 'Quantity' },
    rows: {
      sd: 'Standard deviation of the daily change of the logarithm',
      growth: 'Growth per day (standard error)',
      b: 'Estimated b',
      half: 'Half-life of a deviation, days',
      corrected: 'The same, without the bias of b',
      level: 'Estimated level',
      t: "Dickey and Fuller's statistic",
      p: 'p-value, from the simulation',
      insideOu: 'Days inside the OU band',
      insideGbm: 'Days inside the GBM band',
      box: 'Changes uncorrelated? Ljung and Box p-value',
      squares: 'Squares uncorrelated? Ljung and Box p-value',
      kurtosis: 'Kurtosis of the changes',
    },
    tableNote: 'The GBM band widens like √t, the OU one does not: a series that comes back always stays inside the first, and now and then leaves the second.',
    growth: (v, se) => `${EN.num(v, 5)} (${EN.num(se, 5)})`,
    none: 'no return',
    after: ({ scans, ether, p }) => [
      `The scans come back. t = ${EN.num(scans.t, 2)} is far below the threshold ${EN.num(scans.critical, 2)}${p.scans === null ? '' : ` (p = ${EN.p(p.scans)}, the smallest possible with this simulation)`}, and a deviation halves in ${EN.num(scans.ou.halfLife, 1)} days. OU is an approximation though: now and then comes a day that a normal law does not foresee, and the residuals are still correlated with one another (p = ${EN.p(scans.residuals.ou.box.p, scans.residuals.ou.box.log10p)}).`,
      `In the price no return shows. t = ${EN.num(ether.t, 2)} does not rule out the walk${p.ether === null ? '' : ` (p = ${EN.num(p.ether, 2)})`}. The daily changes show no correlation (p = ${EN.num(ether.residuals.gbm.box.p, 2)}), as GBM wants, but their squares do (p = ${EN.p(ether.residuals.gbm.squares.p, ether.residuals.gbm.squares.log10p)}): the agitated days come in groups, and a constant volatility is a simplification.`,
      `Two cautions. Not rejecting GBM does not prove it: with two years of data a very slow return would escape the test, as 1.6 says. And the line of the growth goes through the first and the last day by construction, because the estimated growth is their difference divided by the time: it is not a forecast.`,
    ],
  },
  limit: {
    blocks: [
      `We make n independent trials, and every trial can give one of some types of event. The counts of the types follow the multinomial law. Here the trials are very many and every type is rare: type i has probability λ_i/n, so its expected count stays λ_i even when n grows. When the types are more than one, "keeping λ fixed" means this: λ is the list of the expected counts, λ_1, ..., λ_r.`,
      `The result: in the limit the counts are Poisson variables, one per type, independent of one another. With one type only it is the limit of the binomial, that of the grid of coin tosses of Homework #9.`,
      `One remark. The probabilities must add up to 1, so there is also the outcome "none of these types", with probability 1 - Λ/n, where Λ = λ_1 + ... + λ_r. Its count is n minus all the others: it grows with n, and tends to no Poisson. The theorem is about the rare types.`,
    ],
  },
  statement: {
    blocks: [
      { bold: 'Theorem. Let N_1, ..., N_r be the counts of the rare types in n independent trials, with probabilities λ_1/n, ..., λ_r/n. For every choice of x_1, ..., x_r, as n → ∞ with the λ_i fixed, P(N_1 = x_1, ..., N_r = x_r) → Π_i e^(-λ_i) λ_i^(x_i)/x_i!. In the limit the counts are Poisson(λ_i), independent.' },
      { formulas: `s = x_1 + ... + x_r,   Λ = λ_1 + ... + λ_r

P_n(x) = n!/(x_1! ... x_r! (n - s)!) · Π_i (λ_i/n)^(x_i) · (1 - Λ/n)^(n - s)

       = Π_i λ_i^(x_i)/x_i!  ·  A  ·  B  ·  C

  A = n!/((n - s)! n^s) = (1 - 1/n)(1 - 2/n) ... (1 - (s - 1)/n)   →  1
  B = (1 - Λ/n)^n                                                  →  e^(-Λ)
  C = (1 - Λ/n)^(-s)                                               →  1

P_n(x)  →  e^(-Λ) Π_i λ_i^(x_i)/x_i!  =  Π_i [ e^(-λ_i) λ_i^(x_i)/x_i! ]` },
      `The three limits, one by one. A is the product of s - 1 factors, and s is fixed: their number does not grow with n, each tends to 1, so the product does too. For B we take the logarithm: n ln(1 - Λ/n) = -Λ - Λ²/(2n) - ... → -Λ. C is a fixed power of a number that tends to 1.`,
      `The last step shares e^(-Λ) = Π_i e^(-λ_i) among the types. The joint probability becomes a product of factors, each with one count only: it is the definition of independence, and every factor is a Poisson probability.`,
      `The proof does not change if the probabilities are not exactly λ_i/n, as long as n p_i → λ_i. And it holds for any set of counts, not just for one at a time: if the P_n converge one by one to a P that adds up to 1, then Σ_x |P_n(x) - P(x)| → 0 too (Scheffé's lemma). Indeed Σ_x (P(x) - P_n(x)) = 0, so the sum of the absolute values is twice the sum of the positive parts (P(x) - P_n(x))^+ alone: each tends to 0 and never exceeds P(x), which has sum 1.`,
    ],
  },
  transform: {
    blocks: [
      `The generating function G(z) = E[z_1^(N_1) ... z_r^(N_r)] holds the whole law: the coefficient of z_1^(x_1) ... z_r^(x_r) is the probability of those counts. For independent trials it is a product, and the limit can be read in one line.`,
      { formulas: `one trial:   worth z_i if type i comes out, 1 if none does
             (1 - Λ/n) + Σ_i (λ_i/n) z_i  =  1 + Σ_i λ_i (z_i - 1)/n

n trials:    G_n(z) = (1 + Σ_i λ_i (z_i - 1)/n)^n  →  exp(Σ_i λ_i (z_i - 1))
                    = Π_i e^(λ_i (z_i - 1))

one Poisson: E z^N = Σ_k e^(-λ) (λz)^k/k! = e^(-λ) e^(λz) = e^(λ(z - 1))` },
      `The limit is the product of the generating functions of r Poisson variables: Poisson again, independent again. That the convergence of the generating functions, for z_i between 0 and 1, gives that of the probabilities is the continuity theorem; the proof of 2.1 does not need it.`,
    ],
  },
  distance: {
    blocks: [
      `A limit says where one arrives, not how much is missing. To measure it we need a distance between the two laws. The total variation is the largest difference between the probabilities that the two give to the same event: TV(P, Q) = max_A |P(A) - Q(A)| = (1/2) Σ_x |P(x) - Q(x)|.`,
      { formulas: `the ratio depends only on the total s = x_1 + ... + x_r:
  P_n(x)/P(x) = (1 - 1/n)(1 - 2/n) ... (1 - (s - 1)/n) · (1 - Λ/n)^(n - s) · e^Λ

so the distance is the one between the totals:
  TV = (1/2) Σ_s |P(Bin(n, Λ/n) = s) - P(Poisson(Λ) = s)|

expanding the logarithm of the ratio, for large n:
  P_n(x)/P(x) - 1 ≈ (s - (s - Λ)²)/(2n)
  TV ≈ E|(N - Λ)² - N|/(4n),   N ~ Poisson(Λ)` },
      `Given the total, the two laws share it among the types in the same way (2.5): this is why the distance does not depend on how many types there are, but only on Λ. And it falls like 1/n.`,
      { bold: 'Theorem (Le Cam, 1960). TV ≤ Λ²/n.' },
      `Proof, by matching the two laws trial by trial. The multinomial total is the sum of n Bernoulli(p) variables, with p = Λ/n. A Poisson(Λ) is the sum of n independent Poisson(p). A Bernoulli(p) and a Poisson(p) are (1/2)(|1 - p - e^(-p)| + |p - p e^(-p)| + P(Poisson ≥ 2)) = p(1 - e^(-p)) ≤ p² apart, so they can be built on the same experiment so that they differ with probability at most p². The two sums differ only if at least one pair does: the probability is at most n p² = Λ²/n, and the distance between two laws never exceeds the probability that two variables with those laws differ.`,
      `Barbour and Hall (1984) improve the constant with another method, quoted here and not proved: TV ≤ (1 - e^(-Λ)) Λ/n. Finally the dependence: two multinomial counts have covariance -n (λ_i/n)(λ_j/n) = -λ_i λ_j/n, negative, because a trial used by one type is lost for the others. As n grows it vanishes too.`,
    ],
  },
  tryLimit: {
    intro: [
      `Every cell is a pair of counts: x events of the first type and y of the second. Drag the point to change the two expected counts (λ_1, λ_2), and the slider to change the number of trials. The map of the differences shows which pairs the multinomial makes more or less likely than the Poisson: the fuller the colour, the larger the difference. With many trials it empties.`,
    ],
    maps: { difference: 'Difference', multinomial: 'Multinomial', poisson: 'Two Poisson' },
    canvasLabel: 'Map of the probabilities of the two counts, with the point of the expected counts to drag',
    axes: { x: 'x', y: 'y' },
    handle: ([a, b]) => `λ = (${EN.plain(a)}, ${EN.plain(b)})`,
    cell: ({ x, y, multinomial, poisson, difference }) => `(${x}, ${y}): multinomial ${EN.sig(multinomial, 3)}, two Poisson ${EN.sig(poisson, 3)}, difference ${EN.sig(difference, 3)}`,
    more: 'More likely with the multinomial',
    less: 'More likely with the two Poisson',
    mean: 'Expected counts',
    probability: 'Probability',
    readout: ({ lambda, n, L, distance, first, barbourHall, leCam, correlation }) =>
      `n = ${EN.int(n)}, λ = (${EN.plain(lambda[0])}, ${EN.plain(lambda[1])}), Λ = ${EN.plain(L)}. Exact distance ${EN.sig(distance, 3)}; at first order ${EN.sig(first, 3)}; Barbour and Hall's bound ${EN.sig(barbourHall, 3)}, Le Cam's ${EN.sig(leCam, 3)}${leCam > 1 ? ' (above 1 it says nothing)' : ''}. Correlation between the two counts: ${EN.sig(correlation, 3)} with the multinomial, 0 with the two Poisson.`,
    lines: { exact: 'Exact distance', first: 'First order', barbourHall: "Barbour and Hall's bound", leCam: "Le Cam's bound" },
    distanceTitle: (lambda) => `The distance between the two laws with λ = (${EN.plain(lambda[0])}, ${EN.plain(lambda[1])}), as the trials grow`,
    trials: (n) => `n = ${EN.int(n)}`,
    distanceNote: 'Logarithmic axes: all the lines fall like 1/n. Drag the vertical line to change n.',
    tableTitle: 'The distance and its bounds',
    cols: { n: 'Trials n' },
    after: [
      `When n is at least ten times Λ the first-order estimate is less than 10% off. The two bounds are wider but ask for no computation: they are needed when the exact distance cannot be computed, for example if the trials have different probabilities.`,
    ],
  },
  samples: {
    intro: [
      `The formulas say that the distance goes to zero; do data notice it? For every n we simulate ${EN.int(hw.SAMPLES)} samples of ${EN.int(hw.VECTORS)} pairs of multinomial counts, and every time the chi-square test compares the table of the pairs with that of two independent Poisson. There is no need to draw all the trials, which get to ${EN.int(hw.SAMPLE_TRIALS[hw.SAMPLE_TRIALS.length - 1])}: those without events are skipped with a geometric jump.`,
    ],
    title: (s) => `Multinomial counts against two Poisson, λ = (${EN.plain(s.lambda[0])}, ${EN.plain(s.lambda[1])})`,
    cols: { n: 'Trials n', distance: 'Exact distance', correlation: 'Measured correlation', exact: 'Exact correlation', rejected: 'Samples that reject the Poisson' },
    readout: (s) => {
      const [a, b] = [s.rows[0], s.rows[s.rows.length - 1]];
      return `With ${EN.int(a.n)} trials the test tells the two laws apart in ${EN.pct1(a.rejected)} of the samples, with ${EN.int(b.n)} in ${EN.pct1(b.rejected)}: the promised share of errors is ${EN.pctPlain(hw.SIGNIFICANCE)}.`;
    },
    after: [
      `With few trials the test sees mostly the dependence: if one type took many events the other has few, and the correlation is negative. From about 100 trials on the rejections are those of a true hypothesis. It does not mean that the laws are equal: with n = 100 the distance is still ${EN.sig(hw.totalVariation(100, 3), 3)}, but ${EN.int(hw.VECTORS)} pairs are not enough to see it.`,
    ],
  },
  converse: {
    blocks: [
      `The link works the other way round too: starting from Poisson counts, the total leads back to the multinomial.`,
      { bold: 'Proposition. If N_1, ..., N_r are independent Poisson(λ_i), then, given the total N_1 + ... + N_r = s, the vector of the counts is multinomial with s trials and probabilities λ_i/Λ.' },
      { formulas: `the total is Poisson(Λ), as a sum of independent Poisson variables:

P(N = x | total s) = Π_i e^(-λ_i) λ_i^(x_i)/x_i!  ÷  e^(-Λ) Λ^s/s!
                   = s!/(x_1! ... x_r!) · Π_i (λ_i/Λ)^(x_i)

for example  λ = (2, 1),  x = (2, 1),  s = 3:
  two Poisson given the total ${EN.num(hw.poissonGivenTotal([2, 1], [2, 1]), 6)}     multinomial ${EN.num(hw.multinomialSplit([2, 1], [2, 1]), 6)}` },
      `It is also why in 2.3 the totals were enough. And it explains a practical use: in the logs of a server the attacks are counted, by type, over a huge number of requests. If every request is an attack on its own, with a small probability, the counts by type are almost independent Poisson variables, even without knowing how many requests went by.`,
      `It all rests on "on its own". The SSH scans of 1.7 do not respect this hypothesis: a Poisson has a variance equal to its mean, here the variance of the daily counts is ${EN.int(scansSummary().variance / scansSummary().mean)} times the mean. The addresses come in groups, for example when a campaign turns many machines on together, and a Poisson model would greatly underestimate the extreme days.`,
    ],
  },
  inequalities: {
    blocks: [
      `Of a random quantity we often know the mean and the variance, not the law. What can we say then about its extreme values? Markov's and Chebyshev's inequalities give an upper bound on their probability that always holds, whatever the law is. They cost little: one line of proof, and no hypothesis beyond a finite mean and a finite variance.`,
    ],
  },
  markov: {
    blocks: [
      { bold: 'Theorem (Markov). If X ≥ 0 has a finite mean, for every a > 0 we have P(X ≥ a) ≤ E X/a.' },
      { formulas: `X discrete, with values x_i ≥ 0 and probabilities p_i:

E X  =  Σ_i x_i p_i
     ≥  Σ_(i: x_i ≥ a) x_i p_i       the terms left out are x_i p_i ≥ 0
     ≥  Σ_(i: x_i ≥ a) a p_i         in those that stay x_i ≥ a
     =  a P(X ≥ a)` },
      `Only two inequalities, and two hypotheses are used: X ≥ 0 in the first, the threshold in the second. Without X ≥ 0 the theorem is false: if X is -1 or 1 with probability 1/2 the mean is 0, but P(X ≥ 1) = 1/2.`,
      `There is also a proof with a drawing. For X ≥ 0 the mean is an area: X = ∫_0^∞ 1{X ≥ t} dt, and taking the means E X = ∫_0^∞ P(X ≥ t) dt, the area under the curve t → P(X ≥ t). From 0 to a the curve stays at least P(X ≥ a), so under it lies the rectangle of base a and height P(X ≥ a). Its area, a P(X ≥ a), does not exceed that under the curve, E X. The chart under the masses, in the "Try it" box of 3.3, is this drawing.`,
    ],
  },
  chebyshev: {
    blocks: [
      { bold: 'Theorem (Chebyshev). If X has a finite mean μ and a finite variance σ², for every ε > 0 we have P(|X - μ| ≥ ε) ≤ σ²/ε². With ε = kσ: P(|X - μ| ≥ kσ) ≤ 1/k².' },
      { formulas: `it is Markov for Y = (X - μ)², which is always ≥ 0 and has mean σ²:

  |X - μ| ≥ ε   if and only if   Y ≥ ε²
  P(|X - μ| ≥ ε) = P(Y ≥ ε²) ≤ E Y/ε² = σ²/ε²

directly, for a discrete X:
  σ² = Σ_i (x_i - μ)² p_i ≥ Σ_(i: |x_i - μ| ≥ ε) (x_i - μ)² p_i ≥ ε² P(|X - μ| ≥ ε)` },
      `X may be negative: it is enough that the squared deviation is not. And it says nothing for k ≤ 1, because the bound is at least 1.`,
      `The weak law of large numbers follows at once. The mean of n independent values with variance σ² has variance σ²/n, so P(|X̄ - μ| ≥ ε) ≤ σ²/(nε²) → 0. It is the inequality used in Homework #3 for the error of the relative frequency.`,
    ],
  },
  equality: {
    blocks: [
      `The bounds cannot be improved if only those numbers are known, because for some laws they are reached.`,
      { formulas: `Markov,  mean m ≤ a:
  P(X = 0) = 1 - m/a,   P(X = a) = m/a
  E X = m,   P(X ≥ a) = m/a = E X/a

Chebyshev,  mean μ, standard deviation σ, k ≥ 1:
  P(X = μ) = 1 - 1/k²,   P(X = μ - kσ) = P(X = μ + kσ) = 1/(2k²)
  Var X = (kσ)²/k² = σ²,   P(|X - μ| ≥ kσ) = 1/k²` },
      `These are the only laws with equality in Markov: in the proof the two inequalities become equalities only if there is no mass between 0 and a, and none above a. To get a smaller bound one must know something more about the law: 3.5 deals with this.`,
    ],
  },
  tryMasses: {
    intro: [
      `A law on the points from 0 to 10. Drag the top of a bar to change its probability: the others are rescaled in proportion, so the sum stays 1. Drag the point on the axis to change the threshold. The ready-made examples include the two cases in which the bound is reached.`,
    ],
    names: { markov: 'Markov', chebyshev: 'Chebyshev' },
    presets: { decreasing: 'Decreasing', flat: 'Uniform', markov: 'Equality in Markov', chebyshev: 'Equality in Chebyshev' },
    presetsLabel: 'Examples',
    canvasLabel: 'Bars of the probabilities of the values from 0 to 10, to drag, with the threshold on the axis',
    threshold: (inequality, x, eps) => (inequality === 'markov' ? `a = ${EN.num(x, 2)}` : `μ + ε = ${EN.num(x, 2)}, ε = ${EN.num(eps, 2)}`),
    mass: (x, p) => `P(X = ${x}) = ${EN.num(p, 3)}`,
    masses: 'Below the threshold',
    beyond: { markov: 'From the threshold up', chebyshev: 'At least ε away from the mean' },
    mean: 'Mean',
    thresholdName: { markov: 'Threshold a', chebyshev: 'Thresholds μ ± ε' },
    readout: (f) => {
      const tight = Math.abs(f.bound - f.exact) < 1e-9 ? 'the bound is reached' : timesEn(f.bound, f.exact);
      if (f.inequality === 'markov') return `E X = ${EN.num(f.law.mean, 2)}. P(X ≥ ${EN.num(f.threshold, 2)}) = ${EN.num(f.exact, 3)}; the bound is E X/a = ${EN.num(f.bound, 3)}: ${tight}.${f.bound >= 1 ? ' A bound of 1 or more says nothing.' : ''}`;
      return `μ = ${EN.num(f.law.mean, 2)}, σ² = ${EN.num(f.law.variance, 2)}. P(|X - μ| ≥ ${EN.num(f.threshold, 2)}) = ${EN.num(f.exact, 3)}; the bound is σ²/ε² = ${EN.num(f.bound, 3)}: ${tight}.${f.bound >= 1 ? ' A bound of 1 or more says nothing.' : ''}`;
    },
    survivalTitle: { markov: 'The mean is the area under the curve, and the rectangle fits in it', chebyshev: 'The same for (X - μ)², whose mean is σ²' },
    survivalAxes: { markov: { x: 't', y: 'P(X ≥ t)' }, chebyshev: { x: 't', y: 'P((X - μ)² ≥ t)' } },
    area: { markov: (v) => `Area under the curve: E X = ${EN.num(v, 2)}`, chebyshev: (v) => `Area under the curve: σ² = ${EN.num(v, 2)}` },
    rectangle: 'Rectangle: threshold times probability',
    corner: (f) => `Threshold ${EN.num(f.level, 2)}, probability ${EN.num(f.exact, 3)}: the rectangle has area ${EN.num(f.level * f.exact, 3)}, the curve ${EN.num(f.area, 3)}`,
    survivalTip: (t, s) => `t = ${EN.num(t, 2)}, probability ${EN.num(s, 3)}`,
    survivalNote: 'The inequality says that the rectangle lies under the curve. What is left between the two is what the bound wastes.',
    after: [
      `Try to remove all the waste. For Markov it can only be done by moving all the mass to 0 and to the threshold; any mass elsewhere adds area under the curve without raising the rectangle.`,
    ],
  },
  continuous: {
    intro: [
      `The optional part of the assignment. For laws with a density the two proofs stay the same, with integrals instead of sums.`,
    ],
    proofs: `Markov, X ≥ 0 with density f:
  E X = ∫_0^∞ x f(x) dx  ≥  ∫_a^∞ x f(x) dx  ≥  ∫_a^∞ a f(x) dx  =  a P(X ≥ a)

Chebyshev, X with density f, mean μ, variance σ²:
  σ² = ∫ (x - μ)² f(x) dx  ≥  ∫_(|x - μ| ≥ ε) (x - μ)² f(x) dx  ≥  ε² P(|X - μ| ≥ ε)

any law, discrete, continuous or mixed:
  a 1{X ≥ a} ≤ X   for X ≥ 0   →   a P(X ≥ a) ≤ E X`,
    general: [
      `The last line is the general proof. 1{X ≥ a} is 1 if X ≥ a and 0 otherwise: in the first case a ≤ X, in the second 0 ≤ X. The mean of 1{X ≥ a} is the probability P(X ≥ a), and taking the mean keeps the inequalities. The drawing of 3.1 holds for every law too: the curve t → P(X ≥ t) becomes continuous, and the rectangle always fits under it.`,
    ],
    laws: { uniform: 'Uniform on (0, 2)', exponential: 'Exponential', lognormal: 'Lognormal', pareto: 'Pareto', normal: 'Normal' },
    negative: 'The normal law takes negative values too: Markov cannot be applied. The chart shows Chebyshev.',
    aLabel: (a) => `a = ${EN.plain(a)}`,
    kLabel: (k) => `k = ${EN.plain(k)}`,
    title: (key, f) => {
      const name = { uniform: 'Uniform', exponential: 'Exponential', lognormal: 'Lognormal', pareto: 'Pareto', normal: 'Normal' }[key];
      return f.inequality === 'markov' ? `${name} law, mean 1: the probability beyond a = ${EN.plain(f.threshold)}` : `${name} law, mean 1: the probability more than ${EN.plain(f.k)} standard deviations away`;
    },
    axes: { x: 'x', y: 'density' },
    density: 'Density',
    tail: 'Probability beyond the threshold',
    tails: 'Probability far from the mean',
    mean: 'Mean',
    densityTip: (x, y) => `x = ${EN.num(x, 2)}, density ${EN.num(y, 3)}`,
    readout: (key, f) => {
      const bound = f.inequality === 'markov' ? `Markov's bound 1/a = ${EN.num(f.bound, 3)}` : `Chebyshev's bound 1/k² = ${EN.num(f.bound, 3)}`;
      const exact = f.inequality === 'markov' ? `P(X ≥ ${EN.plain(f.threshold)})` : `P(|X - 1| ≥ ${EN.num(f.threshold, 3)})`;
      return `${exact} = ${EN.sig(f.exact, 3)}; ${bound}: ${timesEn(f.bound, f.exact)}.`;
    },
    tailsTitle: { markov: "Markov's bound and the true probability, as the threshold grows (mean 1)", chebyshev: "Chebyshev's bound and the true probability, as the threshold grows" },
    bound: { markov: "Markov's bound, 1/a", chebyshev: "Chebyshev's bound, 1/k²" },
    level: { markov: (v) => `a = ${EN.num(v, 2)}`, chebyshev: (v) => `k = ${EN.num(v, 2)}` },
    tailsNote: 'Logarithmic scale. Where a line stops the probability is zero: the uniform, for example, ends at 2.',
    after: [
      `The distance from the bound depends on the tails. At 5 standard deviations from the mean Chebyshev gives 1/25: with the normal it is ${EN.int(hw.chebyshevBound(5) / hw.densityBeyond(hw.DENSITIES.normal, 5 * Math.sqrt(hw.DENSITIES.normal.variance)))} times the true probability, with the Pareto, which has heavy tails, ${EN.num(hw.chebyshevBound(5) / hw.densityBeyond(hw.DENSITIES.pareto, 5 * Math.sqrt(hw.DENSITIES.pareto.variance)), 1)}. A bound that holds for heavy tails too cannot be tight with light ones.`,
    ],
  },
  tighter: {
    intro: [
      `Who knows more can promise more. Three more pieces of information, three tighter bounds: looking at one side only, knowing the moment generating function, knowing that the density has one peak.`,
    ],
    cantelli: {
      statement: 'Theorem (Cantelli, 1928). On one side only, P(X - μ ≥ kσ) ≤ 1/(1 + k²) for every k > 0.',
      proof: [`Let Y = X - μ. For every u ≥ 0, if Y ≥ ε then Y + u ≥ ε + u > 0, so (Y + u)² ≥ (ε + u)². Markov on (Y + u)² gives P(Y ≥ ε) ≤ E(Y + u)²/(ε + u)² = (σ² + u²)/(ε + u)². The bound holds for every u: the best is the smallest, at u = σ²/ε, where it is σ²/(σ² + ε²). With ε = kσ it is 1/(1 + k²).`],
    },
    chernoff: {
      statement: 'Theorem (Chernoff, 1952). For every s > 0, P(X ≥ a) ≤ e^(-sa) E e^(sX). For the normal law, P(X - μ ≥ kσ) ≤ e^(-k²/2).',
      proof: [`X ≥ a is the same as e^(sX) ≥ e^(sa), and e^(sX) is positive: it is Markov again. Then one picks the best s. For the standard normal E e^(sZ) = e^(s²/2), so the bound is e^(s²/2 - sk), smallest at s = k. It falls exponentially, not like a power.`],
    },
    gauss: {
      statement: 'Theorem (Gauss, 1823). If the density has one peak, at ν, and τ² = E(X - ν)², then P(|X - ν| ≥ kτ) ≤ 4/(9k²).',
      proof: [
        `A density with one peak at ν is a mixture of uniform densities on intervals that have ν as an end: X - ν = U·Y, with U uniform on (0, 1) independent of Y. Given Y = y, the probability that |U y| exceeds a is 1 - a/|y| if |y| > a, otherwise 0. For every y > 0 we have (1 - a/y)^+ ≤ 4y²/(27a²), with equality at y = 3a/2, where (y - a)/y³ is largest. Taking the mean, P(|X - ν| ≥ a) ≤ 4 E Y²/(27a²); but τ² = E U² E Y² = E Y²/3, and 4τ²/(9a²) is left.`,
        `Vysochanskij and Petunin (1980) brought the same 4/(9k²) to the deviations from the mean, for k ≥ √(8/3), about ${EN.num(Math.sqrt(8 / 3), 2)}. It is the three-sigma rule without the normal law: beyond 3 standard deviations there is at most ${EN.pct1(hw.unimodalBound(3))}, if there is only one peak.`,
      ],
    },
    names: { chebyshev: 'Chebyshev, two sides', unimodal: 'One peak, two sides', normalTwo: 'Normal, exact, two sides', cantelli: 'Cantelli, one side', chernoff: 'Chernoff for the normal, one side', normalOne: 'Normal, exact, one side' },
    title: 'The probability at k standard deviations: bounds and normal law',
    note: 'Logarithmic scale. The dashed lines are the exact probabilities of the normal law, the continuous ones the bounds.',
    tableTitle: 'The same values at 1, 2, 3, 4 and 5 standard deviations',
    neededTitle: 'How many standard deviations it takes to promise at most α',
    alpha: 'α',
    after: [
      `To promise at most 1% Chebyshev needs ${EN.num(Math.sqrt(1 / 0.01), 1)} standard deviations, one peak ${EN.num(2 / (3 * Math.sqrt(0.01)), 1)}, the normal ${EN.num(hw.normalQuantile(0.995), 1)}. Who promises more asks for more: that there is one peak, or even that the law is normal. If the hypothesis is false the promise does not hold any more.`,
    ],
  },
  alarm: {
    intro: [
      `The inequalities at work. We want an alarm on the SSH scans of 1.7 that rings, when all is normal, at most on a certain share of the days. Seven rules, from the one that assumes least to the one that assumes most, learn the threshold from a period; the days that follow say whether the promise was kept.`,
    ],
    thresholds: `m and s: mean and standard deviation of the days learnt;   α: the share of alarms promised

Markov            m/α
Chebyshev         m + s/√α
Cantelli          m + s √(1/α - 1)
one peak          m + 2s/(3√α)
normal            m + z s,          z = the 1 - α quantile of the normal law
lognormal         like the normal, on the logarithms of the counts
quantile          the value that the days learnt exceeded in the share α`,
    training: { first: 'The first year', all: 'Both years' },
    title: (f) => `Scans per day and thresholds, with at most ${EN.pctPlain(f.alpha)} of false alarms promised`,
    learnt: 'Days learnt',
    later: 'Days that follow',
    rules: { markov: 'Markov', chebyshev: 'Chebyshev', cantelli: 'Cantelli', unimodal: 'One peak', normal: 'Normal', lognormal: 'Lognormal', quantile: 'Quantile' },
    needs: { markov: 'only the mean', chebyshev: 'mean and variance', cantelli: 'mean and variance', unimodal: 'mean, variance, one peak', normal: 'that the law is normal', lognormal: 'that the logarithms are normal', quantile: 'that the future is like the past' },
    dayTip: (date, x, above, total) => `${dateEn(date)}: ${EN.int(x)} addresses; above ${above === 1 ? 'one threshold' : `${above} thresholds`} out of ${total}`,
    tableTitle: (f) => `The thresholds, learnt on ${EN.int(f.days)} days`,
    cols: { rule: 'Rule', needs: 'What it needs', threshold: 'Threshold', learnt: (n) => `Alarms in the ${EN.int(n)} days learnt`, later: (n) => (n ? `Alarms in the next ${EN.int(n)}` : 'Alarms later') },
    count: (k, n) => `${EN.int(k)} (${EN.pct1(k / n)})`,
    readout: (f) => {
      const row = (rule) => f.rows.find((r) => r.rule === rule);
      const after = f.laterDays ? ` In the next ${EN.int(f.laterDays)} days the alarms are ${EN.int(row('chebyshev').later)} with Chebyshev, ${EN.int(row('lognormal').later)} with the lognormal and ${EN.int(row('quantile').later)} with the quantile; a share of ${EN.pctPlain(f.alpha)} would be ${EN.num(f.alpha * f.laterDays, 0)}.` : '';
      return `Markov asks for ${EN.int(row('markov').threshold)} addresses, ${EN.num(row('markov').threshold / f.mean, 0)} times the mean; Chebyshev for ${EN.int(row('chebyshev').threshold)}; the quantile for ${EN.int(row('quantile').threshold)}.${after}`;
    },
    after: [
      `On the days learnt Markov, Chebyshev and Cantelli always keep the promise, by construction: they are the inequalities applied to the empirical law of those days, with s dividing by n. On the future the promise holds if the future follows the same law. In the second year it does not: there are more high days, and with α = ${EN.pctPlain(hw.ALARM_DEFAULT.alpha)} the lognormal threshold and that of the quantile ring ${EN.int(laterAlarms('lognormal'))} and ${EN.int(laterAlarms('quantile'))} times instead of the ${EN.num(hw.ALARM_DEFAULT.alpha * openingAlarm().laterDays, 0)} promised.`,
      `The price of caution is in the column of the thresholds: with Markov it takes a day with 1/α times the addresses of an average one before anybody notices. In practice one uses a tight threshold, recomputed often, or looks for a model that follows the level, like the OU of 1.7.`,
    ],
  },
  checks: {
    intro: "Every computation of this page is compared with an independent reference: the two generators with their C code; the simulations with a port of the same algorithms to Python; the moments, the errors and the distances with mpmath, at 40 digits, starting from other formulas; the estimates and the tests with NumPy and SciPy; the p-values of Kolmogorov and Smirnov with Steck's determinant, computed with 600 digits, because SciPy stops at six; the discrete laws with exact fractions. The checks are repeated now, in your browser.",
    summary: (ok, total) => `${ok} of ${total} checks passed`,
    details: (n) => `The ${n} checks, one by one`,
    cols: { check: 'Check', expected: 'Expected', actual: 'Obtained', result: 'Result' },
    groups: { generator: 'The generator', processes: 'The processes (1.1-1.4)', error: 'The error of the steps (1.5)', estimates: 'The estimates and the two series (1.6-1.7)', limit: 'From the multinomial to the Poisson (2)', inequalities: 'The inequalities (3)', laws: 'The laws of the tests' },
    ok: 'passed',
    failed: 'failed',
  },
  tests: {
    intro: [
      `The hypothesis tests of the page, at the ${EN.pctPlain(hw.SIGNIFICANCE)} level. The last column says what to expect. "Accept": the hypothesis is true by construction, and a rejection is an error of the first kind, which happens once in ${EN.int(1 / hw.SIGNIFICANCE)}. "Reject": it is false by construction. For the multinomial with ${EN.int(hw.SAMPLE_TRIALS[2])} trials or more the hypothesis is false, but by so little that ${EN.int(hw.VECTORS)} pairs of counts cannot tell: there too the outcome to expect is "accept". "Depends on the data": nobody knows the right answer, and this is the question being asked.`,
      `Where the same test is repeated many times, the share of rejections takes the place of the p-value: if the hypothesis is true it must be close to ${EN.pctPlain(hw.SIGNIFICANCE)}.`,
    ],
    cols: { subject: 'What', hypothesis: 'Null hypothesis', statistic: 'Statistic', p: 'p-value', verdict: `At ${EN.pctPlain(hw.SIGNIFICANCE)}`, expected: 'Expected' },
    rows: {
      gbmEnd: { subject: 'GBM, the final values (1.2)', hypothesis: 'follow the exact lognormal law' },
      gbmNoise: { subject: 'GBM, the noise of the first path (1.2)', hypothesis: 'follows the normal law N(0, 1)' },
      gbmBox: { subject: 'GBM, the same noise (1.2)', hypothesis: 'no correlation, up to 10 steps apart' },
      ouEnd: { subject: 'OU, the final values (1.3)', hypothesis: 'follow the exact normal law' },
      ouNoise: { subject: 'OU, the noise of the first path (1.3)', hypothesis: 'follows the normal law N(0, 1)' },
      ouBox: { subject: 'OU, the same noise (1.3)', hypothesis: 'no correlation, up to 10 steps apart' },
      gbmMany: { subject: 'GBM, the final values, repeated (1.4)', hypothesis: 'follow the exact lognormal law' },
      ouMany: { subject: 'OU, the final values, repeated (1.4)', hypothesis: 'follow the exact normal law' },
      scansWalk: { subject: 'SSH scans (1.7)', hypothesis: 'b = 1: no return to a level' },
      scansBox: { subject: 'SSH scans, the changes (1.7)', hypothesis: 'uncorrelated, up to 10 days' },
      scansSquares: { subject: 'SSH scans, the squared changes (1.7)', hypothesis: 'uncorrelated, up to 10 days' },
      etherWalk: { subject: 'Ethereum (1.7)', hypothesis: 'b = 1: no return to a level' },
      etherBox: { subject: 'Ethereum, the changes (1.7)', hypothesis: 'uncorrelated, up to 10 days' },
      etherSquares: { subject: 'Ethereum, the squared changes (1.7)', hypothesis: 'uncorrelated, up to 10 days' },
      limit: (n) => ({ subject: `Multinomial with ${EN.int(n)} trials, repeated (2.4)`, hypothesis: 'the pairs of counts are two independent Poisson' }),
    },
    statistic: { D: (v) => `D = ${v}`, Q: (v, df) => `Q = ${v}, χ²(${df})`, t: (v) => `t = ${v}` },
    many: (n) => `${EN.int(n)} repetitions`,
    share: (v) => `rejected in ${EN.pct1(v)} of the cases`,
    verdicts: { reject: 'rejected', accept: 'not rejected' },
    expected: { accept: 'accept', reject: 'reject', depends: 'depends on the data' },
    pending: 'The rows of the tests still being computed arrive as soon as they are ready.',
    after: [
      `The proof that the simulation is right is not in the single p-values, but in the shares of the repeated rows. The hypotheses on the real series stay open even when they are not rejected, as 1.7 says.`,
    ],
  },
  history: {
    intro: ['In red the milestones that the assignment names directly; the others are the context.'],
    items: [
      { year: '1713', title: 'Jakob Bernoulli: the law of large numbers', text: 'In the "Ars conjectandi", published after his death, he proves that the relative frequency approaches the probability. With Chebyshev, a century and a half later, the same law will fit in one line.' },
      { year: '1823', title: 'Gauss: one peak', text: 'In the "Theoria combinationis observationum", written to justify least squares, he proves the bound 4/(9k²) for errors with one peak: the inequality of 3.5.' },
      { year: '1837', title: 'Poisson: the law of rare events', task: true, text: 'In the "Recherches sur la probabilité des jugements" he obtains his law as the limit of the binomial with many trials and a small probability: part 2 with one type only.' },
      { year: '1853-1867', title: 'Bienaymé and Chebyshev', task: true, text: 'Bienaymé proves the inequality in 1853, in a note on least squares; Chebyshev finds it again in 1867, and in 1874 acknowledges that Bienaymé came first. The one on the mean alone carries the name of Andrey Markov, a student of Chebyshev, but it was already in the works of the master.' },
      { year: '1900', title: 'Bachelier: prices as random motion', text: 'In his thesis, "Théorie de la spéculation", he describes the prices of the Paris stock exchange with a Brownian motion, five years before Einstein. His price can become negative: the multiplicative one of 1.2 will come later.' },
      { year: '1905-1908', title: 'Einstein and Langevin', text: 'Einstein explains Brownian motion with the collisions of molecules, and predicts how far a particle goes: the square of the distance grows like the time. In 1908 Langevin writes the equation with friction, the same as that of 1.3 for the speed.' },
      { year: '1923', title: 'Wiener: the process, mathematically', text: 'He builds Brownian motion as a law on continuous functions: that of 1.1, which today carries his name.' },
      { year: '1928', title: 'Cantelli: one side only', text: 'He presents at the Congress of mathematicians in Bologna the inequality for deviations in one direction, the first of 3.5.' },
      { year: '1930', title: 'Uhlenbeck and Ornstein', task: true, text: "They solve Langevin's equation for the speed of a particle: normal at every instant, with a memory that fades exponentially. It is the process of 1.3." },
      { year: '1931', title: 'Gibrat: proportional growth', text: 'Firms grow by random percentages that do not depend on their size, so their size becomes lognormal: the same multiplicative mechanism as in 1.2.' },
      { year: '1944-1951', title: 'Itô: calculus with chance', text: 'He defines the integral with respect to Brownian motion and the rule (dW)² = dt, which in 1.2 makes the typical path grow at the rate μ - σ²/2.' },
      { year: '1951', title: 'Donsker: the limit for the whole path', text: 'The random walk, rescaled, becomes Brownian motion as a whole path, not only instant by instant: the theorem that 1.1 quotes.' },
      { year: '1952', title: 'Chernoff: exponential bounds', text: 'Markov applied to e^(sX), with the best s, gives bounds that fall exponentially: the tools with which the guarantees of randomized algorithms are proved today.' },
      { year: '1955-1974', title: 'Maruyama and Milstein: simulating the equations', text: 'Maruyama proves that the step-by-step simulation converges to the solution; Milstein, in 1974, adds the term that takes the error from order 1/2 to order 1.' },
      { year: '1959-1973', title: 'Osborne, Samuelson, Black, Scholes and Merton', task: true, text: 'Osborne and Samuelson describe prices with geometric Brownian motion; in 1973 Black, Scholes and Merton derive the price of options from it. Their formulas use a constant volatility, the hypothesis that 1.7 calls into doubt.' },
      { year: '1960-1984', title: 'How close the Poisson is', text: 'Le Cam proves the bound Λ²/n in 1960, McDonald studies the multinomial in 1980, Barbour and Hall find in 1984 the constant (1 - e^(-Λ))Λ: the bounds of 2.3.' },
      { year: '1977', title: 'Vasicek: interest rates', text: 'He uses the Ornstein-Uhlenbeck process for interest rates, which tend to come back to a normal level. Like all the processes of 1.3, it can become negative.' },
      { year: '1979-2010', title: 'Dickey and Fuller: the test of the walk', text: "They find the law of the t statistic when there is no return, different from Student's. In 2010 MacKinnon publishes its thresholds with more decimals, those used in 1.6." },
      { year: '1980', title: 'Vysochanskij and Petunin: the three-sigma rule', text: "They extend to the deviations from the mean Gauss's bound, which held around the peak. With one peak, beyond 3 standard deviations there is less than 5%." },
    ],
    after: [
      'Three centuries, two ideas. One is a sum of small random steps, which becomes Brownian motion, then prices and speeds. The other is the most cautious answer possible when only one or two numbers of the law are known.',
    ],
  },
  conclusion: {
    paras: ({ gbm, ou, samples, checks, scans, ether, alarms }) => {
      const row = (rule) => alarms.rows.find((r) => r.rule === rule);
      const [few, many] = [samples.rows[0], samples.rows[2]];
      return [
        `The loop of Homework #9 stayed the same: only the line of the increment changed. With an increment proportional to the value geometric Brownian motion is born; with one that pulls towards a level, the Ornstein-Uhlenbeck process. The steps used are exact, and 1.4 puts it to the test by counting how often the test rejects.`,
        `The paths differ in everything that matters. At time ${EN.plain(hw.HORIZON)} the variance of GBM is ${EN.sig(hw.GBM.variance(hw.HORIZON, gbm.sim.params), 3)} and keeps growing; that of OU is ${EN.sig(hw.OU.variance(hw.HORIZON, ou.sim.params), 3)} and has already stopped. GBM remembers every shove, OU forgets half of it every ${EN.sig(hw.halfLife(ou.sim.params.theta), 2)} units of time. One path is enough to tell them apart, if it is long enough: the SSH scans come back to their level (t = ${EN.num(scans.t, 2)}), for the price of Ethereum the test sees no return (t = ${EN.num(ether.t, 2)}, threshold ${EN.num(ether.critical, 2)}).`,
        `With rare types and many trials the multinomial becomes a product of independent Poisson laws, and the distance falls like 1/n. With ${EN.int(few.n)} trials the test tells the two laws apart in ${EN.pct1(few.rejected)} of the samples, with ${EN.int(many.n)} in ${EN.pct1(many.rejected)}, as if they were the same.`,
        `Markov and Chebyshev are proved in two lines, hold for every discrete, continuous or mixed law, and cannot be improved without knowing more. The field test showed their price and their worth: in the second year of scans Chebyshev's threshold gave ${EN.int(row('chebyshev').later)} alarms, the one learnt from the past ${EN.int(row('quantile').later)} instead of the ${EN.num(alarms.alpha * alarms.laterDays, 0)} promised.`,
        `The ${EN.int(checks.total)} checks against independent references are ${checks.ok === checks.total ? 'all passed' : `passed in ${EN.int(checks.ok)} cases`}.`,
      ];
    },
  },
  download: {
    title: 'Download the code',
    text: 'The complete program in HTML, CSS and JavaScript, with no dependencies, in Italian and English: after extracting the archive it opens with a double click on index.html, even offline. With node homework10.js it prints the checks and the numbers of the three parts in the terminal; the options that change the simulations are in the README.',
    contents: 'Contents: index.html, style.css, homework10.js (computations, charts and command line), app.js (interface and texts), README.txt.',
    zip: 'Download homework10',
    online: 'Open the program online',
  },
  standalone: {
    subtitle: 'Geometric Brownian motion and Ornstein-Uhlenbeck, from the multinomial to the Poisson, Markov and Chebyshev',
    course: 'Statistics, MSc in Cybersecurity, Sapienza University of Rome',
    online: 'Online version',
  },
};

export const HW10_TEXTS = { it, en };
