Homework #8 - Statistics - Nicholas Arcari
Sapienza University of Rome, MSc in Cybersecurity

ITALIANO

La correlazione e la regressione su un dataset (X, Y) qualsiasi: un
campione simulato con la correlazione scelta, i vostri punti (da trascinare
o da incollare), due colonne numeriche delle 22.544 connessioni del test set
di NSL-KDD, il quartetto di Anscombe o le altezze di Galton. Il programma
costruisce la covarianza e il coefficiente di correlazione r, ne mostra la
geometria (r e' il coseno fra i vettori delle deviazioni), i limiti, la
legge nel campione (la densita' esatta di Fisher, la z, il test t) e le
correlazioni di rango di Spearman e Kendall; risolve il problema dei minimi
quadrati, il funzionale F(a, b), con le derivate e completando i quadrati;
disegna le due rette di regressione e verifica che r e' la media geometrica
dei due coefficienti, anche in aritmetica esatta con interi di lunghezza
arbitraria; poi r come varianza spiegata, l'inferenza sulla retta e la
regressione verso la media. Nella sicurezza: le variabili ridondanti di
NSL-KDD e la correlation power analysis su tracce simulate di AES. Sei
riquadri "Prova": i vostri punti, la legge di r, la retta da muovere, le
due rette da -1 a 1, e l'attacco. I grafici si ingrandiscono (Ctrl +
rotella, due dita, oppure un rettangolo trascinato; doppio clic per tornare
alla vista intera).

Come si apre
  Estrarre tutto l'archivio in una cartella e aprire index.html con un
  doppio clic: funziona anche offline, senza server. Si apre in inglese;
  IT / EN in alto cambia lingua.

Da terminale
  node homework8.js [--data anscombe1|anscombe2|anscombe3|anscombe4|galton|
                     simulated|nslkdd] [--file punti.csv [--header]]
                    [--rho 0.6] [--n 100] [--seed 2026] [--x src_bytes]
                    [--y dst_bytes] [--class all] [--log] [--sigma 4]
                    [--traces 1000]
  stampa medie, deviazioni standard, covarianza, r con il test t e
  l'intervallo di Fisher, Spearman e Kendall, le due rette di regressione,
  la media geometrica dei coefficienti accanto a r, la verifica esatta, un
  attacco CPA sulle tracce simulate e le verifiche. --file legge due colonne
  qualsiasi (virgola, punto e virgola, tabulazione o spazi; con la virgola
  decimale usate il punto e virgola o lo spazio). Le variabili di NSL-KDD
  sono duration, src_bytes, dst_bytes, count, srv_count, serror_rate,
  srv_serror_rate, rerror_rate, srv_rerror_rate, same_srv_rate,
  diff_srv_rate, dst_host_count, dst_host_srv_count e
  dst_host_same_srv_rate.

I dati
  NSL-KDD, file KDDTest+.txt (22.544 record), del Canadian Institute for
  Cybersecurity, University of New Brunswick:
    https://www.unb.ca/cic/datasets/nsl.html
  Il programma ne contiene 14 colonne numeriche e l'etichetta, codificate in
  homework8.js. La licenza del dataset:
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
  Le tracce della CPA sono simulate: nessun dispositivo e nessuna misura.

Contenuto
  index.html   la pagina
  style.css    lo stile
  homework8.js i dati, i calcoli, i grafici e la riga di comando
  app.js       l'interfaccia e i testi (italiano e inglese)
  README.txt   questo file


ENGLISH

Correlation and regression on any dataset (X, Y): a simulated sample with
the chosen correlation, your own points (to drag or to paste), two
numerical columns of the 22,544 connections of the NSL-KDD test set,
Anscombe's quartet or Galton's heights. The program builds the covariance
and the correlation coefficient r, shows its geometry (r is the cosine
between the vectors of the deviations), its limits, its law in the sample
(Fisher's exact density, the z, the t test) and the rank correlations of
Spearman and Kendall; it solves the least squares problem, the functional
F(a, b), with derivatives and by completing the squares; it draws the two
regression lines and checks that r is the geometric mean of the two
coefficients, also in exact arithmetic with integers of any length; then r
as explained variance, inference on the line and regression towards the
mean. In security: the redundant variables of NSL-KDD and correlation power
analysis on simulated AES traces. Six "Try it" boxes: your points, the law
of r, the line to move, the two lines from -1 to 1, and the attack. The
charts zoom (ctrl + wheel, two fingers, or a rectangle dragged; double
click for the whole chart again).

How to open it
  Extract the whole archive into a folder and double click index.html: it
  works offline too, without a server. It opens in English; IT / EN at the
  top changes the language.

From a terminal
  node homework8.js [--data anscombe1|anscombe2|anscombe3|anscombe4|galton|
                     simulated|nslkdd] [--file points.csv [--header]]
                    [--rho 0.6] [--n 100] [--seed 2026] [--x src_bytes]
                    [--y dst_bytes] [--class all] [--log] [--sigma 4]
                    [--traces 1000]
  prints means, standard deviations, covariance, r with the t test and
  Fisher's interval, Spearman and Kendall, the two regression lines, the
  geometric mean of the coefficients next to r, the exact check, a CPA
  attack on the simulated traces and the checks. --file reads any two
  columns (comma, semicolon, tab or spaces; with a decimal comma use the
  semicolon or the space). The variables of NSL-KDD are duration,
  src_bytes, dst_bytes, count, srv_count, serror_rate, srv_serror_rate,
  rerror_rate, srv_rerror_rate, same_srv_rate, diff_srv_rate,
  dst_host_count, dst_host_srv_count and dst_host_same_srv_rate.

The data
  NSL-KDD, file KDDTest+.txt (22,544 records), from the Canadian Institute
  for Cybersecurity, University of New Brunswick:
    https://www.unb.ca/cic/datasets/nsl.html
  The program holds 14 of its numerical columns and the label, encoded in
  homework8.js. The licence of the dataset:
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
  The traces of the CPA are simulated: no device and no measurement.

Contents
  index.html   the page
  style.css    the style
  homework8.js data, computations, charts and command line
  app.js       interface and texts (Italian and English)
  README.txt   this file
