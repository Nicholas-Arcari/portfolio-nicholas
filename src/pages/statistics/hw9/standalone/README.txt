Homework #9 - Statistics - Nicholas Arcari
Sapienza University of Rome, MSc in Cybersecurity

ITALIANO

Due esercizi. Il primo: il processo di Poisson di intensita' lambda,
definito in tre modi equivalenti e simulato in tre modi che li seguono
(interarrivi esponenziali, prima il conteggio e poi tempi uniformi, una
griglia di lanci di moneta). Le distribuzioni empiriche dei tempi di
interarrivo e dei tempi di arrivo sono confrontate con Exp(lambda) e
Gamma(k, lambda), con il test di Kolmogorov-Smirnov esatto, Ljung-Box, il
chi quadrato e l'indice di dispersione, e le leggi sono dimostrate; poi la
sovrapposizione e il diradamento, e gli arrivi veri del laboratorio della
tesina (venti host benigni e uno scanner con nmap -T4 e -T1), messi alla
prova con il test di Lilliefors. Il secondo: l'esercizio di regressione
dell'Homework #8 con una parabola al posto della retta, il funzionale
F(a, b, c), le due parabole, il coefficiente di determinazione R^2 e
quando coincide con r^2 (R^2 = r^2 + (1 - r^2) rho^2, verificato anche in
aritmetica esatta), il test F, i gradi piu' alti e il condizionamento.
Quattro riquadri "Prova": il processo dal vivo, il processo costruito con
lanci di moneta, la parabola da trascinare, e quando R^2 = r^2. I grafici
si ingrandiscono (Ctrl + rotella, due dita, oppure un rettangolo
trascinato; doppio clic per tornare alla vista intera).

Come si apre
  Estrarre tutto l'archivio in una cartella e aprire index.html con un
  doppio clic: funziona anche offline, senza server. Si apre in inglese;
  IT / EN in alto cambia lingua.

Da terminale
  node homework9.js [--lambda 2] [--T 100] [--R 2000] [--seed 2026] [--k 5]
                    [--data anscombe1|anscombe2|anscombe3|anscombe4|galton|
                     simulated|nslkdd] [--file punti.csv [--header]]
                    [--x src_bytes] [--y dst_bytes] [--class all] [--log]
                    [--n 100] [--c 1] [--sigma 0.5] [--shift 0]
  stampa una traiettoria del processo con i test dei suoi interarrivi e
  dei suoi arrivi, le ripetizioni (T_k contro Gamma(k, lambda), N(T)
  contro Poisson(lambda T)), i flussi del laboratorio, poi la retta e la
  parabola del dataset scelto con R^2, r^2, la correlazione parziale, il
  test F e la verifica esatta, e le verifiche. --file legge due colonne
  qualsiasi (virgola, punto e virgola, tabulazione o spazi; con la virgola
  decimale usate il punto e virgola o lo spazio).

I dati
  Gli arrivi del laboratorio vengono dalla tesina:
    N. Arcari, "Sequential Probability Ratio Tests and Martingales: Wald's
    Theory Applied to Port-Scan Detection", Statistics (33516), MSc in
    Cybersecurity (LM-66), Sapienza University of Rome, November 2026.
    https://nicholas-arcari.github.io/portfolio-nicholas/#/statistics/thesis
  Sono i file data/lab/benign/conn.log, data/lab/nmap-T4/conn.log e
  data/lab/nmap-T1/conn.log del suo zip (registri di Zeek), di cui
  homework9.js contiene gli istanti di inizio delle connessioni, al
  microsecondo, con le impronte SHA-256 dei file.
  NSL-KDD, file KDDTest+.txt (22.544 record), del Canadian Institute for
  Cybersecurity, University of New Brunswick:
    https://www.unb.ca/cic/datasets/nsl.html
  La licenza del dataset:
    "You may redistribute, republish, and mirror the ISCX NSL-KDD dataset in
    any form. However, any use or redistribution of the data must include a
    citation to the NSL-KDD dataset and the paper referenced below."
  L'articolo da citare:
    M. Tavallaee, E. Bagheri, W. Lu, A. Ghorbani, "A Detailed Analysis of
    the KDD CUP 99 Data Set", Second IEEE Symposium on Computational
    Intelligence for Security and Defense Applications (CISDA), 2009.
    https://ieeexplore.ieee.org/document/5356528
  Il quartetto di Anscombe: F. J. Anscombe, "Graphs in Statistical
  Analysis", The American Statistician 27(1), 1973, 17-21.
  Le altezze di Galton: F. Galton, "Regression towards Mediocrity in
  Hereditary Stature", Journal of the Anthropological Institute 15, 1886,
  246-263 (il data frame Galton del pacchetto R HistData).

Contenuto
  index.html   la pagina
  style.css    lo stile
  homework9.js i dati, i calcoli, i grafici e la riga di comando
  app.js       l'interfaccia e i testi (italiano e inglese)
  README.txt   questo file


ENGLISH

Two exercises. The first: the Poisson process of rate lambda, defined in
three equivalent ways and simulated in three ways that follow them
(exponential gaps, first the count and then uniform times, a grid of coin
tosses). The empirical distributions of the interarrival times and of the
arrival times are compared with Exp(lambda) and Gamma(k, lambda), with the
exact Kolmogorov-Smirnov test, Ljung-Box, the chi-square and the index of
dispersion, and the laws are proved; then superposition and thinning, and
the real arrivals of the laboratory of the thesis (twenty benign hosts and
a scanner running nmap -T4 and -T1), put to the test with Lilliefors'
test. The second: the regression exercise of Homework #8 with a parabola
instead of a line, the functional F(a, b, c), the two parabolas, the
coefficient of determination R^2 and when it equals r^2
(R^2 = r^2 + (1 - r^2) rho^2, checked also in exact arithmetic), the F
test, higher degrees and conditioning. Four "Try it" boxes: the live
process, the process built from coin tosses, the parabola to drag, and
when R^2 = r^2. The charts zoom (ctrl + wheel, two fingers, or a rectangle
dragged; double click for the whole chart again).

How to open it
  Extract the whole archive into a folder and double click index.html: it
  works offline too, without a server. It opens in English; IT / EN at the
  top changes the language.

From a terminal
  node homework9.js [--lambda 2] [--T 100] [--R 2000] [--seed 2026] [--k 5]
                    [--data anscombe1|anscombe2|anscombe3|anscombe4|galton|
                     simulated|nslkdd] [--file points.csv [--header]]
                    [--x src_bytes] [--y dst_bytes] [--class all] [--log]
                    [--n 100] [--c 1] [--sigma 0.5] [--shift 0]
  prints a path of the process with the tests of its gaps and arrivals,
  the repetitions (T_k against Gamma(k, lambda), N(T) against
  Poisson(lambda T)), the streams of the laboratory, then the line and the
  parabola of the chosen dataset with R^2, r^2, the partial correlation,
  the F test and the exact check, and the checks. --file reads any two
  columns (comma, semicolon, tab or spaces; with a decimal comma use the
  semicolon or the space).

The data
  The arrivals of the laboratory come from the thesis:
    N. Arcari, "Sequential Probability Ratio Tests and Martingales: Wald's
    Theory Applied to Port-Scan Detection", Statistics (33516), MSc in
    Cybersecurity (LM-66), Sapienza University of Rome, November 2026.
    https://nicholas-arcari.github.io/portfolio-nicholas/#/statistics/thesis
  They are the files data/lab/benign/conn.log, data/lab/nmap-T4/conn.log
  and data/lab/nmap-T1/conn.log of its zip (Zeek logs), whose connection
  start times homework9.js holds to the microsecond, with the SHA-256
  fingerprints of the files.
  NSL-KDD, file KDDTest+.txt (22,544 records), from the Canadian Institute
  for Cybersecurity, University of New Brunswick:
    https://www.unb.ca/cic/datasets/nsl.html
  The licence of the dataset:
    "You may redistribute, republish, and mirror the ISCX NSL-KDD dataset in
    any form. However, any use or redistribution of the data must include a
    citation to the NSL-KDD dataset and the paper referenced below."
  The paper to cite:
    M. Tavallaee, E. Bagheri, W. Lu, A. Ghorbani, "A Detailed Analysis of
    the KDD CUP 99 Data Set", Second IEEE Symposium on Computational
    Intelligence for Security and Defense Applications (CISDA), 2009.
    https://ieeexplore.ieee.org/document/5356528
  Anscombe's quartet: F. J. Anscombe, "Graphs in Statistical Analysis",
  The American Statistician 27(1), 1973, 17-21.
  Galton's heights: F. Galton, "Regression towards Mediocrity in Hereditary
  Stature", Journal of the Anthropological Institute 15, 1886, 246-263 (the
  data frame Galton of the R package HistData).

Contents
  index.html   the page
  style.css    the style
  homework9.js data, computations, charts and command line
  app.js       interface and texts (Italian and English)
  README.txt   this file
