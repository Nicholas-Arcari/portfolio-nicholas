var e=`## Perché si replicano gli oggetti

### Che cos'è un oggetto remoto, e che cosa c'è di sbagliato nel tenerlo su un solo server?

Questa lezione riguarda la replicazione software nei sistemi sincroni: tutto ciò che contiene presuppone un perfect failure detector. Lo stesso problema in un sistema sincrono prima o poi è l'argomento della prossima lezione, con Raft.

Il punto di partenza è un **oggetto remoto**: una struttura dati che vive su un server e che più client usano attraverso la rete. L'esempio della lezione è una lista. La lista deve essere remota perché è condivisa: un'operazione fatta da un client deve essere vista dagli altri. Il client 1 chiede al server di aggiungere in coda il numero 3, e la lista diventa $[3]$; poi il client 2 chiede l'elemento in posizione 0, e riceve 3.

Questa soluzione è centralizzata: l'intero oggetto sta su un solo server. Se il server va in crash, l'oggetto è distrutto per sempre.

### Di quanto la replicazione aumenta la disponibilità dell'oggetto?

Un server va in crash con una certa probabilità $p$. Questa probabilità è fissata. Dipende dalla tecnologia del server, perché un hardware poco affidabile si guasta spesso, e da eventi che nessuno controlla, come un terremoto che distrugge la macchina. L'ingegnere che costruisce il sistema non può abbassarla. Quello che può fare è tenere una copia dell'oggetto su più server: questa è la **replicazione**.

In un sistema sincrono un oggetto replicato su $k$ server si può costruire in modo che tolleri $f = k - 1$ crash: l'oggetto continua a funzionare finché un server è vivo. Con tre server, A, B e C, due possono cadere, e l'oggetto diventa indisponibile solo se si guastano tutti e tre.

La **disponibilità** (availability) di un oggetto è la probabilità che funzioni, cioè uno meno la probabilità che si guasti:

- con un solo server la disponibilità è $1 - p$;
- con $N$ repliche i cui guasti sono indipendenti, l'oggetto si guasta solo se si guastano tutte le repliche, il che accade con probabilità $p^N$, quindi la disponibilità è $1 - p^N$.

Poiché $p < 1$, ogni server aggiunto moltiplica per $p$ la probabilità di guasto: la probabilità di guasto decresce esponenzialmente con il numero di repliche. Con $p = 0.1$, per esempio, tre repliche la portano da $0.1$ a $0.001$.

### Perché i guasti devono essere indipendenti, e come si ottiene l'indipendenza?

La formula $1 - p^N$ vale solo se i guasti delle repliche sono indipendenti: tre server si guastano insieme con probabilità $p^3$ solo se il guasto di uno di loro non dice nulla sul guasto degli altri. Repliche identiche non sono indipendenti. Se tutte le repliche eseguono Windows e si attiva un bug di Windows, si attiva su ogni replica: cadono tutte insieme, e averne molte non è servito a nulla.

L'indipendenza si ottiene con la **diversità**. Un insieme di repliche è diverso se le repliche girano su:

- hardware diversi, per esempio una replica su un processore x86, una su ARM e una su RISC-V;
- sistemi operativi diversi, per esempio Linux, FreeBSD e OpenBSD;
- implementazioni diverse dell'oggetto.

## Il modello del sistema e l'oggetto replicato

### Quali processi e quali ipotesi compongono il sistema?

Il modello è quello solito, con una differenza: i processi sono di due tipi.

- I processi sono collegati da perfect point-to-point link.
- I processi possono guastarsi andando in crash.
- È disponibile un perfect failure detector $\\mathcal{P}$, quindi il sistema è sincrono.
- $C$ processi sono **client**, $c_1, c_2, \\dots, c_C$: invocano le operazioni sull'oggetto.
- Gli altri $N$ processi, $p_1, p_2, \\dots, p_N$, implementano l'oggetto distribuito. Ognuno di essi tiene una copia dell'oggetto ed è chiamato **replica**.

### Che cos'è un oggetto distribuito, e come lo usano i client?

Un oggetto distribuito ha uno **stato** e un insieme di **operazioni** consentite.

- Lo stato è la memoria che rappresenta l'oggetto in un dato istante. Lo stato di una lista, all'inizio, è la lista vuota.
- Ogni operazione legge lo stato oppure lo modifica. Su una lista, un'operazione aggiunge un elemento in coda, e un'altra legge un elemento.

Un'operazione è emessa da un client, e ha due eventi, come su un registro (lezione 10):

- l'**invocazione**, scritta \`OBJ.OP_NAME([Arguments])\` seguita dall'identificatore del client che la invoca. Per esempio \`L.Append(1) C1\`: il client $c_1$ invoca l'aggiunta di 1 sulla lista \`L\`;
- la **risposta**, scritta \`OBJ.OK([Return Values])\` seguita dall'identificatore del client. Per esempio \`L.OK() C1\`: la lista conferma l'aggiunta a $c_1$. Un'aggiunta non restituisce valori; un'operazione che legge restituisce ciò che ha letto.

Fra l'invocazione e la risposta l'operazione è **in corso** (pending). Un client non invoca una nuova operazione finché quella in corso non è completata. È l'ipotesi già fatta per i registri, dove un processo non inizia una lettura o una scrittura prima che la sua operazione precedente sia terminata.

L'oggetto è implementato su un insieme di $N$ processi, e questo deve essere del tutto **trasparente** per i client: un client vede la sua aggiunta e la conferma, e non sa che dietro ci sono $N$ repliche.

![Una freccia orizzontale per il client c1. Una freccia con la scritta L.Append(1) C1 scende da essa a un riquadro arancione con la scritta List L, e una freccia con la scritta L.OK() C1 risale dal riquadro alla linea di c1. Sotto il riquadro tre cerchi grigi con le scritte P1, P2 e Pn, con dei puntini fra P2 e Pn.](l18-object)
La lista come la vede il client: l'invocazione \`L.Append(1) C1\` e la risposta \`L.OK() C1\`. Sotto la lista ci sono i processi che la implementano, scritti P1, P2, ..., Pn, che il client non vede. La slide chiama $n$ il loro numero, il testo $N$.

### Perché un solo client è facile, e che cosa cambia con molti client?

Con un solo client il problema è banale. Tutte le repliche partono dalla stessa lista. Per aggiungere 1, il client invia in broadcast l'operazione alle repliche; ogni replica aggiunge 1 e conferma; il client attende le conferme. Una replica può andare in crash prima di confermare, ma il perfect failure detector lo dice al client.

Un sistema distribuito ha molti client, e le loro operazioni si sovrappongono. Nell'esempio delle slide quattro client sono attivi più o meno nello stesso momento: $c_1$ aggiunge 1, $c_2$ legge il primo elemento della lista, $c_3$ aggiunge 2 e $c_4$ legge il primo elemento. Quali valori possono restituire le due letture? Possono restituire entrambe 1? Ogni volta che c'è concorrenza su un oggetto, il comportamento dell'oggetto va definito. È ciò che facevano le semantiche di consistenza per il registro, che è il più semplice degli oggetti: una locazione di memoria che si può scrivere e leggere.

![Quattro frecce orizzontali per i client c1, c2, c3 e c4. Su ogni freccia un riquadro arancione indica un'operazione: Append(1) su c1, una lettura di L all'indice 0 su c2, Append(2) su c3 e la stessa lettura su c4. Il riquadro di c1 inizia per primo, i riquadri di c2 e c3 si sovrappongono a esso e fra loro, e il riquadro di c4 inizia dopo che gli altri tre sono finiti.](l18-concurrent)
Le quattro operazioni concorrenti dell'esempio; ogni riquadro va dall'invocazione alla risposta. Le due letture, scritte \`L[0]\`, chiedono il primo elemento della lista. La lettura di $c_2$ si sovrappone a entrambe le aggiunte, mentre la lettura di $c_4$ inizia dopo che le altre tre operazioni sono finite.

## Criteri di consistenza e linearizzabilità

### Quali criteri di consistenza esistono per un oggetto generico?

Un **criterio di consistenza** definisce i risultati che le operazioni possono restituire: definisce tutte le esecuzioni accettabili. La letteratura ha tre criteri principali.

- **Linearizzabilità** (linearizability), l'unico trattato in dettaglio qui.
- **Consistenza sequenziale** (sequential consistency). È ciò che la lezione 11 ha definito per il registro, generalizzato: deve esistere una sequenza globale di tutte le operazioni che giustifica ciò che vede ogni client. Non cambia nulla se l'oggetto è una lista, una pila, o un sistema operativo a cui si impartiscono comandi.
- **Consistenza causale** (causal consistency). La lezione non ne dà né la definizione formale, che è difficile, né un algoritmo; solo l'idea. Il client A scrive 1 su un oggetto. Il client B legge 1 e poi scrive 2: la scrittura di B è in relazione causale con la scrittura di A, perché B ha scritto 2 dopo aver letto 1. Allora tutti devono vedere l'operazione di A prima della seconda operazione di B. È l'ordine causale dei messaggi (lezione 9), con operazioni su un oggetto al posto dei messaggi.

### Quando un'esecuzione su un oggetto generico è linearizzabile?

Un'esecuzione su un oggetto generico $O$ è **linearizzabile** se per ogni operazione su $O$ si può trovare un punto fittizio, il **punto di linearizzazione**, fra l'inizio e la fine dell'operazione, in cui l'operazione avviene istantaneamente e diventa visibile all'intero sistema. Linearizzabile e atomico vogliono dire la stessa cosa.

È la definizione che la lezione 11 ha dato per il registro, parola per parola. Quella lezione ha usato i punti di linearizzazione, e non la definizione del libro, per questo motivo: la definizione con i punti è generale, e funziona per qualunque oggetto e per qualunque numero di client, mentre la definizione del registro atomico $(1,N)$ del libro funziona solo per un registro con un solo scrittore.

Prese nell'ordine dei loro punti di linearizzazione, le operazioni devono formare un'esecuzione sequenziale corretta dell'oggetto: di una lista, di una pila, di qualunque cosa sia l'oggetto.

### È linearizzabile un'esecuzione con due aggiunte e due letture dell'ultimo elemento?

L'oggetto è una lista, inizialmente vuota. \`Append(v)\` aggiunge $v$ in coda, e \`L.tail\` legge l'ultimo elemento; su una lista vuota restituisce $\\bot$. Le slide mostrano due esecuzioni con quattro client.

Nella prima esecuzione:

- $c_1$ invoca \`Append(1)\`;
- mentre quell'aggiunta è in corso, $c_2$ legge l'ultimo elemento e ottiene 2;
- $c_3$ invoca \`Append(2)\`, che si sovrappone alle due operazioni precedenti;
- $c_4$ legge l'ultimo elemento dopo che \`Append(1)\` è terminata, e ottiene 1.

L'esecuzione è linearizzabile. Le due aggiunte si sovrappongono, quindi l'ordine dei loro punti di linearizzazione si può scegliere. Si mette prima il punto di \`Append(2)\`, poi il punto della lettura di $c_2$, che restituisce 2, poi il punto di \`Append(1)\`: ora la lista è $[2, 1]$, e la lettura di $c_4$ restituisce il suo ultimo elemento, 1.

![Quattro frecce orizzontali per c1, c2, c3 e c4, e sotto di esse una quinta freccia con la scritta TIME. Dei riquadri indicano le operazioni: Append(1) su c1, L.tail=2 su c2, Append(2) su c3 e L.tail=1 su c4. Quattro linee verticali attraversano le frecce: una blu subito dopo l'inizio di Append(2), una arancione e una rossa poco più a destra, e una viola dentro L.tail=1.](l18-linearizable-1)
La prima esecuzione con i suoi punti di linearizzazione, disegnati come linee verticali. Da sinistra a destra: blu, il punto di \`Append(2)\`; arancione, la lettura di $c_2$, che restituisce 2; rossa, \`Append(1)\`, vicino alla fine del suo intervallo; viola, la lettura di $c_4$, che restituisce 1. La slide scrive L.tail=2 per una lettura dell'ultimo elemento che restituisce 2.

Nella seconda esecuzione la lettura di $c_2$ restituisce $\\bot$, e la lettura di $c_4$, che inizia dopo che entrambe le aggiunte sono terminate, restituisce 1. Anche questa esecuzione è linearizzabile, con un'altra scelta dei punti: prima la lettura di $c_2$, quando la lista è ancora vuota; poi \`Append(2)\`; poi \`Append(1)\`. La lista è $[2, 1]$ e il suo ultimo elemento è 1. Questo ordine esiste solo perché le due aggiunte si sovrappongono: \`Append(1)\` è invocata per prima, ma il suo punto si può mettere proprio alla fine del suo intervallo, dopo il punto di \`Append(2)\`.

![Le stesse quattro frecce c1, c2, c3 e c4. Riquadri: Append(1) su c1, L.tail=\\bot su c2, Append(2) su c3 e L.tail=1 su c4. Append(1) finisce poco dopo l'inizio di Append(2), e L.tail=1 inizia dopo che sono finite entrambe.](l18-linearizable-2)
La seconda esecuzione. La slide scrive il risultato $\\bot$ della lettura di $c_2$ come L.tail=\\bot, con il comando LaTeX non interpretato. Le due aggiunte si sovrappongono solo per poco, e basta per mettere il punto di \`Append(1)\` dopo quello di \`Append(2)\`.

### Quali esecuzioni su una pila sono linearizzabili?

Una pila (stack) ha due operazioni: \`Push(x)\` mette $x$ in cima alla pila, e \`Pop()\` toglie l'elemento in cima e lo restituisce. Dopo il push di un primo elemento e il push di un secondo, un pop restituisce il secondo.

![Due esecuzioni, una sopra l'altra, ognuna con due frecce orizzontali per c1 e c2. Sopra: Push(A) e poi Pop()=A su c1, Push(B) e poi Pop()=B su c2; i due push si sovrappongono, e così i due pop. Sotto: Push(A) e poi Pop()=B su c1, Push(B) e poi Pop()=B su c2; un'ellisse rossa racchiude i due pop.](l18-stack)
Le due esecuzioni su una pila. Sopra, quella linearizzabile, con l'ordine $E$ scritto più sotto. Sotto, quella in cui entrambi i pop restituiscono B: la slide cerchia in rosso i due pop e dice che l'esecuzione non è lecita rispetto alla specifica di una pila.

Nella prima esecuzione delle slide $c_1$ invoca \`Push(A)\` e più tardi un \`Pop()\` che restituisce A; $c_2$ invoca \`Push(B)\`, che si sovrappone all'altro push, e più tardi un \`Pop()\` che restituisce B e si sovrappone all'altro pop. L'esecuzione è linearizzabile, con l'ordine

$$E = \\{\\text{Push}(B),\\ \\text{Push}(A),\\ \\text{Pop}() = A,\\ \\text{Pop}() = B\\}$$

Dopo i due push la pila contiene B e, sopra di esso, A. Il primo pop toglie A, il secondo toglie B, e la pila è vuota.

Nella seconda esecuzione $c_1$ invoca \`Push(A)\` e poi un \`Pop()\` che restituisce B; $c_2$ invoca \`Push(B)\` e poi un \`Pop()\` che restituisce B. Questa esecuzione non è linearizzabile, e non è nemmeno sequenzialmente consistente. B è stato inserito una volta sola, quindi due pop diversi non possono restituirlo entrambi: nessun ordinamento delle quattro operazioni è un'esecuzione lecita di una pila, quali che siano i tempi delle operazioni. Un'esecuzione come questa non soddisfa alcun criterio: non è il comportamento di una pila.

## Condizioni sufficienti per un oggetto linearizzabile

### Su che cosa devono accordarsi le repliche di un oggetto linearizzabile?

La domanda è come implementare un oggetto replicato linearizzabile generico, qualcosa che non sia un registro. È difficile, perché le repliche devono accordarsi su due cose:

- sull'insieme delle invocazioni che gestiscono: se la replica 1 esegue un'aggiunta, deve eseguirla anche la replica 2;
- sull'ordine in cui le gestiscono: due repliche che eseguono le stesse aggiunte in due ordini diversi tengono due liste diverse.

È il problema che risolve il total order broadcast (lezione 17), e sotto il total order broadcast c'è il consenso. Ne segue subito una prima conseguenza: un oggetto linearizzabile generico non si può implementare in un sistema asincrono, nemmeno con 100 processi di cui uno solo può andare in crash, perché lì il consenso non si può risolvere (lezione 15).

### Quali tre condizioni sono sufficienti?

Bastano tre condizioni sulle invocazioni: se un'implementazione le rispetta, l'oggetto è linearizzabile.

- **Atomicity** (atomicità). Data un'invocazione, se una replica dell'oggetto la gestisce, allora ogni replica corretta dell'oggetto la gestisce. Tutto o niente: o l'operazione avviene ovunque, o non avviene affatto.
- **Ordering** (ordinamento). Date due invocazioni, se due repliche le gestiscono entrambe, le gestiscono nello stesso ordine.
- **Blocking operations** (operazioni bloccanti). Il client non vede il risultato di un'operazione finché almeno una replica corretta non l'ha gestita.

Le tre condizioni lavorano insieme. Quando il client riceve la risposta, una replica corretta ha eseguito l'operazione; per l'atomicity ogni replica corretta la esegue; per l'ordering tutte la eseguono nella stessa posizione.

### Le tre condizioni sono anche necessarie?

No. Sono sufficienti: un algoritmo che le garantisce implementa qualunque oggetto linearizzabile, una lista atomica, un albero atomico, ciò che si vuole. Non sono necessarie: alcuni oggetti particolari sono atomici senza di esse.

L'esempio è il registro atomico. Le tre condizioni richiedono il consenso. Il registro atomico, invece, si può implementare in un sistema asincrono con una maggioranza di processi corretti (Read-Impose Write-Majority, lezione 13), un sistema in cui il consenso è impossibile. Quindi la sua implementazione non può usare il consenso, e non soddisfa le tre condizioni. Il contrario non pone problemi: dove il consenso è disponibile c'è un total order broadcast, e su di esso si può costruire un registro come qualunque altro oggetto.

## Replicazione attiva e passiva

### Quali sono le due tecniche che implementano un oggetto linearizzabile?

- **Replicazione attiva** (active replication). Il client contiene un pezzo del software dell'oggetto. Invia ogni operazione a tutte le repliche, e ogni replica la esegue. Con molti client le operazioni devono viaggiare su un total order broadcast: un reliable broadcast non basta, perché due repliche potrebbero ricevere due operazioni in ordini diversi. Quindi la replicazione attiva aggiunge poco alla lezione 17: un total order broadcast nei client e nelle repliche, e niente di più. Viene ripresa nella prossima lezione.
- **Replicazione passiva** (passive replication), detta anche **primary-backup**. Una delle repliche è il **primary**, un leader; le altre sono i **backup**. Il client parla solo con il primary, e il primary si occupa di tenere aggiornati i backup.

![Due diagrammi affiancati. A sinistra, un riquadro grigio Client sopra un riquadro arancione Object Software; da esso partono tre frecce con la scritta Op verso tre riquadri arancioni, Replica 1, Replica 2 e Replica 3, posati sui cerchi grigi P1, P2 e Pn. A destra, un riquadro grigio Client con una freccia con la scritta Op verso un riquadro arancione Primary sul cerchio P1, che ha una corona; da Primary partono delle frecce curve verso due riquadri arancioni Backup, sui cerchi P2 e Pn.](l18-techniques)
Le due tecniche. A sinistra, la replicazione attiva: il client, attraverso il suo pezzo del software dell'oggetto, invia ogni operazione a ogni replica. A destra, il primary-backup: il client invia l'operazione solo al primary, indicato dalla corona, e il primary aggiorna i backup.

### Quali sono i ruoli del primary e dei backup?

Le repliche sono divise in due insiemi.

- Il **primary** è unico: il suo insieme ha un solo elemento. Riceve le invocazioni dei client e restituisce le risposte, ed è l'unica replica che interagisce con i client. Dato un oggetto $O$, il suo primary si scrive $\\mathit{prim}(O)$.
- I **backup** interagiscono solo con il primary. Tengono una copia dell'oggetto, e servono a garantire la tolleranza ai guasti: se il primary va in crash, uno dei backup si fa avanti, diventa il nuovo primary e inizia a parlare con i client.

Tutto ciò che segue presuppone un sistema sincrono, con il perfect failure detector $\\mathcal{P}$.

## Primary-backup finché il primary è corretto

### Come si esegue un'operazione quando nessun processo va in crash?

Il client $c_1$ vuole aggiungere 1 alla lista $L$. Il primary della lista è $p_1$, e i backup sono $p_2$ e $p_3$.

1. Il client invia l'invocazione \`Append(1)\` al primary.
2. Il primary esegue l'operazione sulla propria copia della lista.
3. Il primary invia a ogni backup un messaggio \`update\` con la nuova lista.
4. Ogni backup che riceve l'aggiornamento memorizza la nuova lista e invia una conferma al primary. I link sono perfetti, ma un messaggio può richiedere tempo, quindi il primary ha bisogno delle conferme per sapere che un backup è aggiornato.
5. Quando il primary ha le conferme di tutti i backup, invia la risposta al client.

L'operazione del client inizia con l'invocazione e finisce con la risposta: i cinque passi stanno tutti al suo interno.

![Quattro frecce orizzontali: c1 in alto, poi p1, con la scritta Primary of L, e p2 e p3, con la scritta Backups of L. Un lungo riquadro L.Append(1) su c1. Una freccia Append(1) va da c1 a p1, dove un riquadro dice Update L. Due frecce update L vanno da p1 a p2 e p3; delle frecce rosse Ack tornano da p2 e p3 a p1, dove è scritto All Acks. Poi una freccia Ok() sale da p1 alla fine del riquadro su c1.](l18-normal)
Un'operazione senza crash. Il riquadro su $c_1$ è l'intera operazione, dall'invocazione alla risposta: gli aggiornamenti dei backup e le loro conferme avvengono al suo interno. Nella slide, Update L nel riquadro è l'esecuzione sulla copia del primary, e update L sulle frecce è il messaggio ai backup.

Che l'aggiornamento porti l'intero oggetto o solo l'operazione è un dettaglio dell'implementazione. Con operazioni non deterministiche, però, deve portare lo stato, come si spiega più avanti fra i punti di forza del primary-backup.

Se un secondo client invia \`Append(2)\` mentre la prima operazione è in corso, il primary mette la richiesta in una coda, attende che la prima operazione sia completata, e solo dopo elabora la seconda. Le richieste concorrenti sono serializzate dal primary.

Le tre condizioni valgono:

- **Ordering.** L'ordine in cui il primary esegue le invocazioni è l'ordine delle operazioni sull'oggetto: un solo processo decide per tutti.
- **Atomicity.** Un'operazione si completa solo quando tutti i backup l'hanno eseguita, perché il primary attende tutte le conferme.
- **Blocking operations.** Il client non vede la risposta finché il primary non risponde, e il primary risponde dopo l'esecuzione su tutte le repliche.

Senza guasti non c'è altro da dire. Un solo processo ordina le operazioni, invia ognuna a tutti, attende tutti, e non inizia un'operazione prima che la precedente sia terminata: nel sistema non resta alcuna concorrenza.

### Che cosa succede quando un backup va in crash?

Il primary aggiorna la sua copia e invia l'aggiornamento, ma il backup $p_3$ va in crash e non conferma mai. Con lo schema visto sopra il primary attenderebbe per sempre, e con lui il client. Il client è corretto e ci sono repliche corrette, quindi l'operazione deve terminare.

![Le stesse quattro frecce c1, p1, p2 e p3. La linea di p3 finisce con una stella grande, e la freccia update L inviata a p3 finisce con una stella piccola. Solo p2 invia una freccia rossa Ack a p1. Una breve freccia rossa con la scritta P3 down sale dalla linea di p1, e poi la freccia Ok() va da p1 a c1.](l18-backup-crash)
Il crash di un backup. Una stella è un crash: quella grande sulla linea di $p_3$, quella piccola sull'aggiornamento che $p_3$ non gestisce mai. Il failure detector segnala il crash di $p_3$ (P3 down), quindi le conferme e i crash coprono tutti i processi, e il primary risponde.

La soluzione è quella solita con un perfect failure detector. Il primary attende finché ogni processo è nell'insieme di quelli che hanno confermato o nell'insieme di quelli andati in crash:

$$\\mathit{Crashed} \\cup \\mathit{Acks} = \\Pi$$

A quel punto tutte le repliche corrette hanno gestito l'operazione, e il primary risponde al client.

Gestire il crash di un backup è facile. La vera difficoltà dell'algoritmo è il crash del primary.

## Primary-backup quando il primary va in crash

### In quali situazioni può andare in crash il primary?

Le slide distinguono tre scenari.

1. **Scenario 1:** il primary si guasta dopo che l'operazione è completata, quando non sta gestendo alcuna operazione: ha risposto al client, e poi va in crash.
2. **Scenario 2:** il primary si guasta dopo aver ricevuto tutte le conferme e prima che il client riceva la risposta.
3. **Scenario 3:** il primary si guasta mentre sta inviando i messaggi di aggiornamento, prima di aver ricevuto tutte le conferme: alcuni backup sono aggiornati e altri no.

In tutti e tre i casi bisogna eleggere un nuovo primary fra i backup.

### Che cosa succede se il primary va in crash dopo aver risposto al client?

È il caso fortunato: quando avviene il guasto, nessuna operazione è in corso. I backup eseguono un algoritmo di leader election, come quello con perfect failure detector della lezione 6: uno di loro diventa il nuovo primary, e gli altri restano backup. Il nuovo primary ha l'ultima copia dell'oggetto, quindi può rispondere subito alle nuove richieste. Nelle slide il client invia poi la sua richiesta successiva, \`L[0]\`, al nuovo primary.

![Quattro frecce: c1; p1, con la scritta Dead Primary; p2, con la scritta New Primary of L; p3, con la scritta Backups of L. L'operazione L.Append(1) si svolge come prima: p1 memorizza la lista con l'elemento 1 e invia update L a p2 e p3, che memorizzano la stessa lista; poi le conferme rosse, All Acks e Ok() verso c1. Poi la linea di p1 finisce con una stella. Due linee verticali tratteggiate delimitano la scritta Leader Election. Poi c1 inizia una lettura di L all'indice 0, la cui freccia va a p2.](l18-scenario1)
Scenario 1: il primary va in crash (la stella) dopo la risposta. Fra le due linee tratteggiate i backup eleggono un nuovo primary, $p_2$, che riceve la richiesta successiva di $c_1$, la lettura \`L[0]\`.

### Che cosa succede se il primary va in crash dopo le conferme, prima di rispondere al client?

I backup sono tutti aggiornati e viene eletto un nuovo primary, ma il client non riceve mai la sua risposta: se non si fa nulla, attende per sempre.

Il nuovo primary non può semplicemente inviare la risposta al posto di quello morto, perché non sa che la risposta non è mai stata consegnata. È il client che agisce. Attende la risposta con un timeout, oppure monitora il primary, e quando il timeout scade invia di nuovo la richiesta, al nuovo primary. Il client non sa se la sua operazione è stata eseguita: la ripete proprio perché non può saperlo.

La ripetizione crea un problema. Il nuovo primary vede un \`Append(1)\`, lo esegue, e la lista contiene 1 due volte. La soluzione è rendere uniche le richieste: ogni richiesta porta una coppia $(\\mathit{id}_c, \\mathit{ts})$, l'identificatore del client e un numero di sequenza scelto dal client (un timestamp nelle slide). Una richiesta inviata di nuovo non è una nuova invocazione, quindi porta la stessa coppia. L'identificatore del client serve perché ogni client numera le proprie richieste: il client 1 e il client 2 hanno entrambi una richiesta numero 0. Il nuovo primary riconosce la richiesta come già elaborata, e restituisce il risultato senza aggiornare le repliche.

![Quattro frecce: c1; p1, Dead Primary; p2, New Primary of L; p3, Backups of L. La freccia da c1 a p1 ha la scritta Append(1),ts=0, e gli aggiornamenti verso p2 e p3 hanno la scritta update L ts=0. Dopo All Acks la linea di p1 finisce con una stella, e la freccia Ok() finisce con un'altra stella prima di raggiungere c1. Dopo la Leader Election, fra due linee tratteggiate, c1 invia Append(1), ts=0 a p2, e una freccia torna da p2 a c1.](l18-scenario2)
Lo scenario 2 con le richieste rese uniche. Il primary va in crash dopo tutte le conferme, e la sua risposta Ok() si perde con lui. Dopo l'elezione $c_1$ invia di nuovo la stessa richiesta, con lo stesso timestamp ts=0, e il nuovo primary $p_2$ la riconosce e risponde senza aggiornare i backup. La slide mostra solo il timestamp: l'identificatore del client completa la coppia $(\\mathit{id}_c, \\mathit{ts})$.

Per restituire il risultato, il primary deve conoscerlo, e il risultato non si può sempre ricalcolare. Si consideri un'operazione sulla lista che restituisce il primo elemento e anche lo incrementa. Sulla lista $[1, 2]$ restituisce 1, e la lista diventa $[2, 2]$. Un nuovo primary che ricalcolasse il risultato sulla sua copia restituirebbe 2, che è sbagliato. Quindi le repliche tengono, oltre allo stato dell'oggetto, la lista delle risposte già date: per ogni coppia $(\\mathit{id}_c, \\mathit{ts})$, la risposta. A una richiesta la cui coppia è nella lista si risponde dalla lista, come fa TCP con un pacchetto duplicato. La lista deve stare su tutte le repliche: se la tenesse solo il primary, andrebbe persa con il primary.

### Che cosa succede se il primary va in crash nel mezzo di un aggiornamento?

È il caso difficile. Nell'esempio delle slide il primary $p_1$ esegue \`Append(1)\` e invia l'aggiornamento; il messaggio raggiunge $p_2$, la cui lista diventa $[1]$, mentre il messaggio per $p_3$ si perde quando $p_1$ va in crash, e la lista di $p_3$ resta vuota. I backup sono in stati diversi.

![Quattro frecce: c1; p1, Dead Primary; p2 e p3, Backups of L. La freccia Append(1),ts=0 va da c1 a p1, la cui lista ora contiene 1. Da p1 partono due frecce update L ts=0: quella verso p2 arriva, la lista di p2 contiene 1 e p2 invia una conferma rossa, che raggiunge p1 alla stella del suo crash; l'altra finisce con una stella piccola prima di raggiungere p3, la cui lista è vuota. Il riquadro L.Append(1) su c1 non finisce mai.](l18-scenario3)
Scenario 3: il primary va in crash mentre invia l'aggiornamento. Il messaggio per $p_2$ arriva, mentre quello per $p_3$ si perde (la stella piccola): $p_2$ ha $[1]$, $p_3$ ha la lista vuota, scritta \`L=[]\` nella slide, e il client sta ancora aspettando.

Il nuovo primary deve essere il backup con lo stato più aggiornato, qui $p_2$. Quindi l'elezione non può scegliere semplicemente, per esempio, il processo con l'identificatore più basso: deve tenere conto di quanto è recente lo stato di ogni backup.

Se invece nessun backup ha ricevuto l'aggiornamento, non c'è alcun problema. Nessuno ha l'operazione, come se non fosse mai stata eseguita; il client, che non ha risposta, invia di nuovo la richiesta dopo il suo timeout, e per il nuovo primary è una richiesta nuova, che esegue.

### In quali stati possono essere i backup dopo il crash del primary?

Le slide rispondono con tre domande su una lista con due sole operazioni, append e get. I backup sono $p_2$, $p_3$ e $p_4$, e l'unico processo che va in crash è il primary $p_1$.

- **$p_2$ con $[1]$, $p_3$ con $[\\,]$ e $p_4$ con $[1, 2]$: impossibile.** Il primary avrebbe eseguito \`Append(2)\` quando $p_3$ non aveva ancora eseguito \`Append(1)\`. Un primary termina un'operazione solo quando tutti i backup sono aggiornati, e solo allora inizia la successiva.
- **$p_2$ con $[1]$, $p_3$ con $[\\,]$ e $p_4$ con $[4]$: impossibile.** La prima operazione sulla lista è la prima per tutti. Questa configurazione vorrebbe dire che il primary ha inviato 1 a un backup e 4 a un altro come lo stesso aggiornamento: le slide dicono che il primary si comporterebbe in modo bizantino.
- **L'unica possibilità** è una partizione dei backup in due gruppi, quelli che hanno visto l'ultimo aggiornamento e quelli che non l'hanno visto: per esempio $[1]$, $[\\,]$ e $[1]$.

Per un oggetto generico ogni backup tiene un contatore degli aggiornamenti che ha visto, \`num_up\` nelle slide. Tutti gli aggiornamenti prima dell'ultimo sono stati completati ovunque, quindi due contatori possono differire al massimo di 1. Nell'esempio delle slide le liste sono $[1, 3, 4]$, $[1, 3]$ e $[1, 3, 4]$, con contatori 3, 2 e 3. Lo stato più aggiornato è quello che ha visto più aggiornamenti: il nuovo primary è un backup con il contatore più alto.

![La linea di p1 finisce con una stella, con la scritta Dead Primary. Le frecce di p2, p3 e p4 hanno la scritta Backups of L. Sopra di esse: la lista 1, 3, 4 con num_up=3 su p2, la lista 1, 3 con num_up=2 su p3 e la lista 1, 3, 4 con num_up=3 su p4.](l18-counters)
Gli stati dei tre backup dopo il crash del primary, ognuno con il suo contatore degli aggiornamenti, num_up. L'ultimo aggiornamento ha raggiunto $p_2$ e $p_4$ e non $p_3$: i contatori differiscono al massimo di 1.

### Come si elegge il backup più aggiornato?

Le slide danno un algoritmo. Ogni processo tiene quattro variabili:

- \`primary\`, l'identificatore del primary corrente;
- \`Crashed\`, l'insieme dei processi rilevati come in crash dal perfect failure detector;
- \`update_counter\`, il numero di aggiornamenti che il processo ha visto;
- \`ACKS\`, un array con un insieme per processo. \`ACKS[p]\` raccoglie i messaggi dell'elezione che sostituisce $p$, quando $p$ è un primary andato in crash: se $p_1$ muore e viene eletto $p_3$, i messaggi di quell'elezione sono in \`ACKS[1]\`; se poi muore $p_3$, quelli dell'elezione successiva sono in \`ACKS[3]\`.

\`\`\` Primary-Backup Election Mechanism
Uses:
  BestEffortBroadcast, instance beb;
  PerfectFailureDetector, instance P.

upon event < Init > do
  primary := ⊥;
  Crashed := ∅;
  update_counter := 0;
  ACKS := [∅, ∅, ..., ∅];

upon event < P, Crash | p > do
  Crashed := Crashed ∪ {p};

upon primary ∈ Crashed do
  trigger < beb, Broadcast | [ELECTION, primary, myID, update_counter] >;
  ACKS[primary] := {[ELECTION, primary, myID, update_counter]};
  primary := ⊥;

upon event < beb, Deliver | p, [ELECTION, IDDEADPRIMARY, ID, CNT] > do
  if ACKS[IDDEADPRIMARY] = ∅ then
    Crashed := Crashed ∪ {IDDEADPRIMARY};
    trigger < beb, Broadcast | [ELECTION, IDDEADPRIMARY, myID, update_counter] >;
    primary := ⊥;
  ACKS[IDDEADPRIMARY] := ACKS[IDDEADPRIMARY] ∪ {[ELECTION, IDDEADPRIMARY, ID, CNT]};

upon exists j such that ACKS[j] ∪ Crashed = Π do
  primary := the lowest ID with the highest CNT in ACKS[j];
  ACKS[j] := ∅;
\`\`\`

Le tre fasi di un'elezione:

- **Avvio.** Un processo il cui failure detector segnala il crash del primary invia in broadcast un messaggio \`ELECTION\` con l'identificatore del primary morto, il proprio identificatore e il proprio contatore. Registra il proprio messaggio in \`ACKS\`, e pone \`primary\` a $\\bot$: per il momento non c'è un primary.
- **Adesione.** Un processo può venire a sapere dell'elezione da un messaggio prima che il suo failure detector segnali il crash: il suo detector è solo più lento. La prima volta che riceve un messaggio \`ELECTION\` per un primary morto, il suo insieme in \`ACKS\` per quel primary è ancora vuoto: aggiunge il primary morto a \`Crashed\`, invia in broadcast il proprio messaggio, e pone \`primary\` a $\\bot$. Ogni messaggio ricevuto viene aggiunto all'insieme. Così ogni processo vivo invia il proprio messaggio, una volta. (Sulla slide il messaggio inviato qui porta \`primary\`; nel caso descritto a lezione è lo stesso valore, e l'identificatore ricevuto è quello a cui si riferisce l'elezione.)
- **Fine.** L'elezione per il primary morto $j$ finisce quando ogni processo ha inviato il proprio messaggio oppure è andato in crash: \`ACKS[j] ∪ Crashed = Π\`, dove \`ACKS[j]\` sta per i mittenti dei messaggi che contiene. Il processo sceglie, fra i processi con il contatore più alto, quello con l'identificatore più basso, e svuota l'insieme.

La regola di scelta è la stessa in ogni processo. Nelle slide \`primary\` parte da $\\bot$ per comodità: all'inizio contiene l'identificatore del primo primary, che ogni processo conosce. In alternativa, il primo primary si può eleggere con lo stesso meccanismo, partendo da un valore speciale, per esempio $-1$, trattato come un primary andato in crash.

### Che cosa succede se un processo va in crash durante l'elezione?

I processi scelgono lo stesso primary se hanno raccolto gli stessi messaggi, e un processo che va in crash durante l'elezione può aver inviato il proprio messaggio ad alcuni processi e non ad altri. Nell'esempio di prima, se $p_2$ va in crash mentre invia in broadcast il suo contatore 3, un processo che ha ricevuto il messaggio sceglie $p_2$, e un processo che non l'ha ricevuto sceglie $p_4$.

L'algoritmo si riprende da questa situazione. Il processo che ha scelto $p_2$ rileva presto il suo crash, e avvia un'elezione per il $p_2$ morto. Gli altri vi aderiscono, perché il test è sul loro insieme per $p_2$, che è ancora vuoto, e non sulla variabile \`primary\`; il processo che stava facendo da nuovo primary si ferma, perché anch'esso pone \`primary\` a $\\bot$. Se nessun altro processo va in crash, la seconda elezione finisce con la stessa scelta ovunque.

### Come allinea i backup il nuovo primary?

Il primary eletto non può iniziare subito a rispondere alle richieste. L'atomicity richiede che un aggiornamento sia ricevuto da tutti i backup o da nessuno (dal consenso non si scappa, osservano le slide), e l'aggiornamento di \`Append(1)\` ne ha raggiunti solo una parte. Si supponga che $p_2$, con $[1]$, venga eletto mentre $p_3$ ha ancora $[\\,]$:

- se $p_2$ prosegue subito con un nuovo \`Append(2)\`, la sua lista diventa $[1, 2]$ mentre quella di $p_3$ è ancora vuota: i due contatori differiscono di 2, e la proprietà su cui si basa l'elezione, che due contatori differiscono al massimo di 1, è persa;
- quando il client di \`Append(1)\` invia di nuovo la sua richiesta, $p_2$ trova la risposta nella sua lista delle risposte e risponde senza aggiornare le repliche; se poi $p_2$ va in crash, $p_3$ diventa il primary con la lista vuota, e un'operazione di cui il client ha ricevuto la risposta è persa.

Quindi il nuovo primary deve prima allineare i backup:

1. Non serve ancora le richieste dei client: le mette in una coda.
2. Invia in broadcast il proprio stato, con il proprio contatore, a tutti i backup.
3. Un backup che riceve uno stato con un contatore maggiore del proprio sostituisce con esso il proprio stato; altrimenti non fa nulla. In ogni caso conferma.
4. Quando le conferme e i crash coprono tutti i processi, $\\mathit{Acks} \\cup \\mathit{Crashed} = \\Pi$, il nuovo primary è pronto a servire.

Nell'esempio delle slide il nuovo primary $p_2$ ha $[1, 3, 4]$ con contatore 3: $p_3$, che ha $[1, 3]$, aggiorna la sua lista; $p_4$, che ha già $[1, 3, 4]$, non fa nulla; entrambi confermano.

![La linea di p1 finisce con una stella, Dead Primary. Su p2, con la scritta New Primary, la lista 1, 3, 4; due frecce curve update L counter 3 vanno da p2 a p3 e p4. Su p3 la lista 1, 3 prima della freccia e la lista 1, 3, 4 dopo; su p4 la lista 1, 3, 4 e la scritta Do nothing. Due frecce rosse tornano da p3 e p4 a p2, dove è scritto All Acks, seguito dal testo Ready to serve.](l18-on-par)
Il nuovo primary $p_2$ allinea i backup: invia il suo stato con contatore 3; $p_3$, che aveva $[1, 3]$, lo prende, e $p_4$, che lo aveva già, non fa nulla. Entrambi confermano, e con tutte le conferme $p_2$ è pronto a servire.

## Limiti e proprietà della replicazione

### Si può implementare una lista append-only in un sistema asincrono?

La domanda delle slide: implementate una lista $L$ con due sole operazioni, append e get, in un sistema asincrono con $n = 10$ processi e $f = 1$ guasto, e riceverete 100 dollari. Guadagnerete i soldi?

No. Per mostrare che un oggetto non si può implementare in un modello, basta usarlo per risolvere un problema che si sa impossibile in quel modello; come l'oggetto sarebbe implementato non importa. La lista append-only risolve il consenso:

\`\`\` Consensus on an append-only list
Implements:
  Consensus, instance c.
Uses:
  a linearizable list L with the operations Append and Get.

upon event < c, Init > do
  decided := FALSE;

upon event < c, Propose | v > do
  L.Append(v);

upon L[0] ≠ ⊥ ∧ decided = FALSE do
  decided := TRUE;
  trigger < c, Decide | L[0] >;
\`\`\`

\`L[0]\` si legge con l'operazione get. La lista è linearizzabile, quindi il suo primo elemento è lo stesso per tutti: tutti i processi decidono lo stesso valore, che è uno dei valori proposti. Un processo corretto completa la sua aggiunta, quindi la sua lista non è vuota e decide. Il consenso è impossibile in un sistema asincrono in cui un processo può andare in crash (FLP, lezione 15), quindi una lista del genere non può esistere, e i 100 dollari sono al sicuro.

### Perché una lista append-only è universale?

La stessa lista implementa anche il total order broadcast: per inviare in broadcast un messaggio, un processo lo aggiunge alla lista; per consegnare, un processo legge la lista dall'inizio, e tutti leggono i messaggi nello stesso ordine.

Più in generale, gli elementi della lista non devono essere valori: possono essere operazioni. Ogni oggetto si può costruire sulla lista: un'operazione sull'oggetto viene aggiunta alla lista, e lo stato dell'oggetto si ottiene eseguendo, dall'inizio, le operazioni nella lista. Per un insieme, la lista potrebbe contenere "aggiungi 1", "elimina 2" e "aggiungi 3". Partendo dall'insieme vuoto, la prima aggiunta dà $\\{1\\}$; l'eliminazione lascia $\\{1\\}$, perché 2 non è nell'insieme; la seconda aggiunta dà $\\{1, 3\\}$. Ecco perché una lista append-only è universale: dà un ordine totale delle operazioni, e con l'ordine totale si può simulare qualunque oggetto.

Ne segue che, in un sistema asincrono, la replicazione è impossibile in generale: si possono costruire registri e insiemi, ma non molto di più. In un sistema sincrono prima o poi diventa possibile con una maggioranza di processi corretti, perché allora il consenso si può risolvere. La prossima lezione presenta Raft, che lo fa con l'approccio primary-backup.

### Quali sono i punti di forza e le debolezze del primary-backup?

Punti di forza:

- **È facile da capire.** Tutte le operazioni passano per il primary, che le linearizza. Gli algoritmi facili da capire tendono a vincere: la maggior parte dei grandi sistemi è costruita come client e server, uno schema in cui è difficile sbagliare.
- **Funziona anche se l'esecuzione non è deterministica.** Operazioni come \`getRand()\`, \`currentTimeMillis()\`, o qualunque operazione su un oracolo esterno, come lo scaricamento di una pagina web il cui contenuto può cambiare da un millisecondo all'altro, danno risultati diversi su macchine diverse. Se ogni replica le eseguisse, le repliche finirebbero in stati diversi. Nel primary-backup solo il primary esegue l'operazione, e invia ai backup lo stato risultante. È anche il motivo per cui l'aggiornamento porta lo stato: il primary non può dire ai backup di eseguire \`getRand()\`. Se l'operazione restituisce al client il valore casuale, la risposta viene conservata, come nello scenario 2.
- **Si possono aggiungere nuovi backup in modo relativamente facile:** un nuovo backup è pronto appena riceve lo stato dal primary.
- **Le letture possono essere servite localmente dal primary.** Una lettura non cambia lo stato, quindi il primary le risponde senza contattare i backup, una volta completato l'aggiornamento in corso, se ce n'è uno. Se il primary va in crash prima di rispondere, il client chiede di nuovo.

Debolezze:

- **Consegnare i cambiamenti di stato può essere costoso:** il primary invia l'intero oggetto, e la lista cresce a ogni aggiunta. Dopo un crash, inoltre, il client deve attendere un nuovo primary.
- **I backup sono solo backup.** Non condividono il carico: ogni richiesta passa per il primary, e la banda del primary limita il numero di richieste che il sistema può servire.
- **Lo scenario 3 è difficile da risolvere nei sistemi sincroni prima o poi.** Qui era facile grazie al perfect failure detector. Raft lo risolve.
`;export{e as default};