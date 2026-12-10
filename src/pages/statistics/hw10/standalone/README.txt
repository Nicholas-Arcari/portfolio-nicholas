Homework #10 - Statistics - Nicholas Arcari
Sapienza University of Rome, MSc in Cybersecurity

ITALIANO

Tre parti, nell'ordine della consegna. La prima modifica la simulazione
precedente (il processo di Poisson a passi brevi dell'Homework #9, con la
passeggiata aleatoria del #3 come ponte) perche' generi il moto browniano
geometrico e il processo di Ornstein-Uhlenbeck, con le soluzioni
dimostrate e le traiettorie a confronto: medie, varianze, memoria, che
cosa resta di una spinta. Poi l'errore forte dei metodi di Eulero-Maruyama
e di Milstein, il test di Dickey e Fuller che riconosce il processo da una
traiettoria sola, e due serie vere di 730 giorni: le scansioni sulla porta
22 (SSH) e il prezzo di Ethereum. La seconda dimostra che i conteggi
multinomiali dei tipi rari tendono a Poisson indipendenti, misura la
distanza esatta fra le due leggi e la confronta con i limiti di Le Cam e
di Barbour e Hall. La terza dimostra le disuguaglianze di Markov e di
Chebyshev, anche per le leggi continue, le leggi che le raggiungono,
quelle piu' strette (Cantelli, Chernoff, Gauss) e le soglie di un allarme
sulle scansioni. Cinque riquadri "Prova": lo stesso rumore nei due
processi, il passo di Eulero, indovinare il processo, la mappa dei due
conteggi, le masse da spostare. I grafici si ingrandiscono (Ctrl +
rotella, due dita, oppure un rettangolo trascinato; doppio clic per
tornare alla vista intera).

Come si apre
  Estrarre tutto l'archivio in una cartella e aprire index.html con un
  doppio clic: funziona anche offline, senza server. Si apre in inglese;
  IT / EN in alto cambia lingua.

Da terminale
  node homework10.js [--mu 0.05] [--sigma 0.4] [--theta 2] [--n 1000]
                     [--paths 2000] [--seed 2026 | --random-seed]
  stampa le verifiche e i numeri delle tre parti: i valori finali dei due
  processi contro la teoria, con crescita --mu, volatilita' --sigma (per
  l'Ornstein-Uhlenbeck il rumore e' 100 volte --sigma) e richiamo --theta,
  su --paths traiettorie; l'errore dei metodi a passi; le due serie vere;
  la distanza fra multinomiale e Poisson, anche con --n prove; i limiti a
  k deviazioni standard; le soglie dell'allarme.

I dati
  Le scansioni: quanti indirizzi IP diversi hanno provato la porta 22 dei
  sensori di DShield in ogni giorno, dal 10 dicembre 2024 al 9 dicembre
  2026. SANS Internet Storm Center, campo "sources":
    https://isc.sans.edu/data/port/22
  Licenza Creative Commons BY-NC-SA 4.0
    https://creativecommons.org/licenses/by-nc-sa/4.0/
  Il prezzo di Ethereum in dollari, negli stessi giorni. Coin Metrics,
  Community Data, metrica PriceUSD:
    https://github.com/coinmetrics/data
  Licenza Creative Commons BY-NC 4.0
    https://creativecommons.org/licenses/by-nc/4.0/
  Le due licenze vietano gli usi commerciali; la prima chiede la stessa
  licenza a chi ridistribuisce i dati.

Contenuto
  index.html    la pagina
  style.css     lo stile
  homework10.js i dati, i calcoli, i grafici e la riga di comando
  app.js        l'interfaccia e i testi (italiano e inglese)
  README.txt    questo file


ENGLISH

Three parts, in the order of the assignment. The first modifies the
previous simulation (the Poisson process by short steps of Homework #9,
with the random walk of #3 as a bridge) so that it generates geometric
Brownian motion and the Ornstein-Uhlenbeck process, with the solutions
proved and the trajectories side by side: means, variances, memory, what
is left of a push. Then the strong error of the Euler-Maruyama and
Milstein methods, the test of Dickey and Fuller that recognizes the
process from a single path, and two real series of 730 days: the scans on
port 22 (SSH) and the price of Ethereum. The second proves that the
multinomial counts of rare types tend to independent Poisson counts,
measures the exact distance between the two laws and compares it with the
bounds of Le Cam and of Barbour and Hall. The third proves Markov's and
Chebyshev's inequalities, for continuous laws too, the laws that reach
them, the tighter ones (Cantelli, Chernoff, Gauss) and the thresholds of
an alarm on the scans. Five "Try it" boxes: the same noise in the two
processes, Euler's step, guessing the process, the map of the two counts,
the masses to move. The charts zoom (ctrl + wheel, two fingers, or a
rectangle dragged; double click for the whole chart again).

How to open it
  Extract the whole archive into a folder and double click index.html: it
  works offline too, without a server. It opens in English; IT / EN at the
  top changes the language.

From a terminal
  node homework10.js [--mu 0.05] [--sigma 0.4] [--theta 2] [--n 1000]
                     [--paths 2000] [--seed 2026 | --random-seed]
  prints the checks and the numbers of the three parts: the final values
  of the two processes against the theory, with growth --mu, volatility
  --sigma (for Ornstein-Uhlenbeck the noise is 100 times --sigma) and pull
  --theta, on --paths trajectories; the error of the step-by-step methods;
  the two real series; the distance between multinomial and Poisson, also
  with --n trials; the bounds at k standard deviations; the thresholds of
  the alarm.

The data
  The scans: how many different IP addresses probed port 22 of the DShield
  sensors on every day, from 10 December 2024 to 9 December 2026. SANS
  Internet Storm Center, field "sources":
    https://isc.sans.edu/data/port/22
  Creative Commons BY-NC-SA 4.0 licence
    https://creativecommons.org/licenses/by-nc-sa/4.0/
  The price of Ethereum in dollars, on the same days. Coin Metrics,
  Community Data, metric PriceUSD:
    https://github.com/coinmetrics/data
  Creative Commons BY-NC 4.0 licence
    https://creativecommons.org/licenses/by-nc/4.0/
  Both licences forbid commercial uses; the first asks for the same
  licence when the data are redistributed.

Contents
  index.html    the page
  style.css     the style
  homework10.js data, computations, charts and command line
  app.js        interface and texts (Italian and English)
  README.txt    this file
