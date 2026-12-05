var e=`## Perché le repliche hanno bisogno di un ordine totale

### Che cosa va storto quando le repliche applicano le stesse operazioni in ordini diversi?

Il causal broadcast (lezione 9) ordina solo i messaggi legati da una relazione causale, e lascia ogni processo libero di consegnare i messaggi concorrenti in un ordine qualunque. La lezione 10 ha mostrato con un conto bancario che questo non basta quando le operazioni non commutano, e ha dato la specifica del total order broadcast; l'algoritmo era stato rimandato, perché ha bisogno del consenso. Questa lezione dà l'algoritmo. Riparte dal problema, con l'esempio delle slide.

Tre repliche tengono una copia dello stesso contatore, che all'inizio vale $1$. Due client inviano un'operazione ciascuno a tutte le repliche:

- **Operazione A** (client 1): moltiplicare il contatore per $5$.
- **Operazione B** (client 2): sottrarre $5$ dal contatore.

Le due operazioni sono concorrenti, e i loro messaggi viaggiano a velocità diverse. Le repliche 1 e 2 ricevono A e poi B; la replica 3 riceve B e poi A:

- Repliche 1 e 2: $1 \\times 5 = 5$, poi $5 - 5 = 0$.
- Replica 3: $1 - 5 = -4$, poi $-4 \\times 5 = -20$.

![Due client a sinistra e tre server a destra, con le scritte REPLICA 1, REPLICA 2 e REPLICA 3. Accanto a Client 1 la scritta Operation A: counter*5, accanto a Client 2 la scritta Operation B: counter-5. Da ogni client partono tre frecce verso le tre repliche. Sotto la replica 1 e sotto la replica 2 la scritta Counter=0, sotto la replica 3 la scritta Counter=-20.](l17-counter-replicas)
L'esempio come è disegnato nelle slide: ogni client invia la sua operazione direttamente alle tre repliche, e ogni messaggio ci mette il suo tempo. Le repliche 1 e 2 finiscono con il contatore a $0$, la replica 3 a $-20$.

Il valore del contatore ora è indefinito: un client che chiede alla replica 1 ottiene $0$, e uno che chiede alla replica 3 ottiene $-20$. Prendere il valore che ha la maggior parte delle repliche è un rimedio fragile: qui dà $0$, ma se la replica 1 o la replica 2 va in crash, una copia dice $0$, l'altra dice $-20$, e non c'è più una maggioranza.

Nessuno dei due valori è sbagliato in sé. Se tutte le repliche applicano A e poi B, finiscono tutte a $0$; se tutte applicano B e poi A, finiscono tutte a $-20$. Sono entrambi stati legittimi del contatore, perché le due operazioni sono concorrenti e ciascuna delle due può venire per prima. Quello che non si può accettare è che alcune repliche siano in uno stato e altre nell'altro: le repliche di una struttura dati devono essere sempre consistenti fra loro.

### Come risolve il problema il total order broadcast, e che cosa lascia aperto?

I client non inviano le operazioni direttamente alle repliche: ogni client affida la sua operazione a un total order broadcast, e ogni replica applica le operazioni nell'ordine in cui il broadcast le consegna. L'ordine è lo stesso in ogni replica, quindi tutte le repliche attraversano la stessa sequenza di stati.

![Gli stessi due client e le stesse tre repliche, senza le frecce. Ogni client e ogni replica ha un riquadro con la scritta TO BROADCAST. Accanto a ogni replica l'elenco Operation A, Operation B, e la scritta Counter=0.](l17-counter-tob)
Lo stesso sistema con un total order broadcast fra i client e le repliche: i riquadri con la scritta TO BROADCAST, uno in ogni client e in ogni replica. Qui il broadcast consegna A e poi B in ogni replica, e i tre contatori sono a $0$.

Due cose non sono promesse:

- **Quale ordine.** Il broadcast può consegnare A prima di B, o B prima di A: garantisce solo che la scelta sia la stessa per tutti.
- **Quando.** La specifica non parla di tempo. Non dice, per esempio, che al tempo 10 entrambe le operazioni sono state consegnate ovunque: una garanzia di questo tipo richiede un sistema sincrono, e non fa parte del corso. In un dato istante una replica può aver applicato entrambe le operazioni (contatore $0$) e un'altra solo la prima (contatore $5$). È garantito invece che le repliche che non vanno in crash convergono: prima o poi anche la seconda replica consegna B, e arriva a $0$.

Questa differenza temporanea non è un ostacolo per l'uso principale del total order broadcast, la replicated state machine delle prossime lezioni, che realizza una struttura dati qualunque su un insieme di repliche. Le letture si possono far passare dal total order broadcast come ogni altra operazione: una replica allora risponde a una lettura solo dopo aver applicato tutte le operazioni che la precedono nell'ordine, e ogni replica risponde dallo stesso stato.

## La specifica del total order broadcast

### Quali tipi di proprietà compongono una specifica di ordine totale?

Una specifica di total order broadcast è composta di solito da quattro proprietà:

- **Validity:** i messaggi inviati in broadcast dai processi corretti prima o poi vengono consegnati, almeno dai processi corretti.
- **Integrity:** non viene consegnato alcun messaggio spurio e alcun duplicato.
- **Agreement:** i processi, almeno quelli corretti, consegnano lo stesso insieme di messaggi.
- **Order:** i processi, almeno quelli corretti, che consegnano gli stessi messaggi li consegnano nello stesso ordine.

Validity e integrity sono quelle di tutti i broadcast del corso. Agreement e order si possono enunciare ciascuna in due forme, **non uniforme** o **uniforme**, e scelte diverse danno specifiche diverse. Una proprietà non uniforme vincola solo i processi corretti. Una proprietà uniforme tiene conto anche di ciò che un processo guasto ha fatto prima di andare in crash: gli eventi avvenuti in un processo qualunque limitano ciò che i processi corretti devono fare. È la stessa differenza che separa il regular reliable broadcast dallo uniform reliable broadcast (lezione 8).

### Quali sono l'interfaccia e le proprietà del total order broadcast regolare?

Il modulo del libro (Module 6.1) ha come nome di istanza \`tob\` e due eventi:

- **Richiesta** \`< tob, Broadcast | m >\`: invia in broadcast un messaggio $m$ a tutti i processi.
- **Indicazione** \`< tob, Deliver | p, m >\`: consegna un messaggio $m$ inviato in broadcast dal processo $p$.

Le sue proprietà sono quelle già elencate nella lezione 10:

- **TOB1 (validity):** se un processo corretto $p$ invia in broadcast un messaggio $m$, allora $p$ prima o poi consegna $m$.
- **TOB2 (no duplication):** nessun messaggio è consegnato più di una volta.
- **TOB3 (no creation):** se un processo consegna un messaggio $m$ con mittente $s$, allora $m$ è stato inviato in broadcast in precedenza dal processo $s$.
- **TOB4 (agreement):** se un messaggio $m$ è consegnato da un processo corretto, allora $m$ prima o poi è consegnato da ogni processo corretto.
- **TOB5 (total order):** siano $m_1$ e $m_2$ due messaggi qualunque, e siano $p$ e $q$ due processi corretti qualunque che consegnano $m_1$ e $m_2$. Se $p$ consegna $m_1$ prima di $m_2$, allora $q$ consegna $m_1$ prima di $m_2$.

Le prime quattro sono le proprietà del regular reliable broadcast. TOB1 parla del solo mittente, ma insieme a TOB4 implica che ogni processo corretto consegna il messaggio. TOB5 è la proprietà nuova. Questa versione si chiama regolare, o non uniforme, perché TOB4 e TOB5 riguardano solo i processi corretti: un processo che sta per andare in crash può consegnare, prima del crash, messaggi che nessun altro consegna, oppure gli stessi messaggi in un altro ordine.

### Perché una proprietà su due messaggi basta a ordinare sequenze intere?

TOB5 è enunciata per una coppia di messaggi, ma fissa l'ordine dell'intera sequenza. Supponiamo che un processo corretto $p$ consegni cinque messaggi nell'ordine $m_1, m_2, m_3, m_4, m_5$, e che un altro processo corretto $q$ consegni gli stessi messaggi in un ordine diverso, per esempio $m_1, m_3, m_2, m_4, m_5$. Due ordinamenti diversi degli stessi messaggi contengono sempre due messaggi in ordine opposto: qui $p$ consegna $m_2$ prima di $m_3$, e $q$ consegna $m_3$ prima di $m_2$. Questa coppia viola TOB5. Quindi, se nessuna coppia è violata, i processi corretti consegnano esattamente la stessa sequenza.

### Che cosa cambia nello uniform total order broadcast?

Nel modulo uniforme (Module 6.2, istanza \`utob\`) gli eventi e le prime tre proprietà sono gli stessi. Agreement e total order sono estese ai processi che vanno in crash:

- **UTOB4 (uniform agreement):** se un messaggio $m$ è consegnato da un processo (corretto o guasto che sia), allora $m$ prima o poi è consegnato da ogni processo corretto.
- **UTOB5 (uniform total order):** siano $m_1$ e $m_2$ due messaggi qualunque, e siano $p$ e $q$ due processi qualunque che consegnano $m_1$ e $m_2$ (corretti o guasti che siano). Se $p$ consegna $m_1$ prima di $m_2$, allora $q$ consegna $m_1$ prima di $m_2$.

L'agreement è un vincolo su insiemi di messaggi. Sia $M$ l'insieme dei messaggi consegnati dai processi corretti, che è lo stesso per tutti loro, e sia $M_p$ l'insieme consegnato da un processo guasto $p$ prima del suo crash:

- con lo uniform agreement, $M_p \\subseteq M$: al processo guasto può mancare qualche messaggio, ma non consegna mai un messaggio che i processi corretti non consegnano;
- con l'agreement non uniforme, $M_p$ può contenere messaggi che non sono in $M$.

![Due riquadri. A sinistra, Uniform Agreement (UA): If a process (correct or not) TODelivers a message m, then all correct processes will eventually TODeliver m. A destra, Non Uniform Agreement (NUA): If a correct process TODelivers a message m, then all correct processes will eventually TODeliver m. Sotto ogni testo un'esecuzione con tre processi, in cui una freccia spessa è una consegna: p1 consegna m4, m2, m3 e m1, p2 consegna m1, m2, m3 e m4, e la linea di p3 finisce con uno scoppio. A sinistra p3 consegna m1, m4 e m3, e sul suo m2 è disegnata una croce rossa. A destra p3 consegna m1, m5, m4 e m3, e il suo m5 è cerchiato in rosso.](l17-agreement)
Le due forme di agreement nelle slide, che scrivono TODeliver per la consegna del total order broadcast; una freccia spessa è una consegna, e lo scoppio è il crash di $p_3$. I processi corretti $p_1$ e $p_2$ consegnano $M = \\{m_1, m_2, m_3, m_4\\}$. A sinistra $p_3$ non consegna mai $m_2$ (la croce rossa) e non consegna niente fuori da $M$: lo uniform agreement vale. A destra $p_3$ consegna $m_5$ (cerchiato), che nessun processo corretto consegna: lo permette solo l'agreement non uniforme. I due processi corretti consegnano i quattro messaggi in due ordini diversi apposta: l'agreement vincola gli insiemi, e l'ordine è materia dell'altra proprietà.

L'agreement non dice nulla sull'ordine, in nessuna delle due forme. È lo uniform total order a vincolare l'ordine in cui un processo guasto consegna ciò che consegna. Letta alla lettera, UTOB5 parla solo di coppie di messaggi che entrambi i processi consegnano, quindi non vieta a un processo guasto di saltare un messaggio. L'algoritmo di questa lezione dà di più: quando è costruito su uno uniform consensus, ciò che un processo guasto consegna prima del crash è un prefisso della sequenza consegnata dai processi corretti, senza buchi.

### Un total order broadcast è anche un FIFO broadcast, o un causal broadcast?

No. L'ordine totale richiede che tutti consegnino i messaggi nello stesso ordine, e non dice nulla su quale ordine sia: come ha spiegato la lezione 10, l'ordine totale è ortogonale all'ordine FIFO e all'ordine causale. Per vedere che la risposta non può essere sì, si prenda un qualunque algoritmo di total order broadcast e si sostituisca la sua regola di ordinamento con una che, di proposito, inverte l'ordine FIFO o l'ordine causale: ogni processo consegna ancora la stessa sequenza, quindi l'algoritmo è ancora un total order broadcast, e non è né FIFO né causale. L'algoritmo di questa lezione, così com'è, può già consegnare due messaggi dello stesso mittente nell'ordine opposto, come mostrerà la sua esecuzione.

## L'algoritmo basato sul consenso

### Su quali astrazioni è costruito l'algoritmo?

L'algoritmo usa due astrazioni come scatole nere: un regular reliable broadcast, e il consenso, di cui usa molte istanze.

![Un riquadro con la scritta Total Order Broadcast. Sopra, una freccia TOBroadcast(m) che entra e una freccia TODeliver(sm, m) che esce. Sotto due riquadri: Reliable Broadcast, collegato da una freccia rbBroadcast(m) che scende e da una freccia rbDeliver(sm, m) che sale, e Consensus, collegato da una freccia propose(sn, list) che scende e da una freccia decide(sn, list) che sale.](l17-stack)
I moduli dell'algoritmo, con i nomi delle slide. Negli eventi dei due broadcast $s_m$ è il mittente del messaggio $m$. Gli eventi del consenso hanno due argomenti: il primo, $s_n$, identifica l'istanza di consenso, cioè il round, e il secondo è l'insieme di messaggi proposto o deciso.

Ogni astrazione ha un compito:

- **Il reliable broadcast diffonde.** Un processo che vuole inviare in broadcast un messaggio lo manda a tutti con il reliable broadcast, così che ogni processo corretto prima o poi lo conosca.
- **Il consenso ordina.** I processi eseguono una sequenza di istanze di consenso, una per **round**. In ogni round ogni processo propone l'insieme dei messaggi che ha ricevuto e non ha ancora consegnato; il consenso sceglie uno degli insiemi proposti, lo stesso per tutti; ogni processo ordina l'insieme scelto con una regola deterministica e ne consegna i messaggi in quell'ordine.

Le istanze di consenso sono indipendenti l'una dall'altra. Per tenerle separate basta scrivere il numero di round in ogni messaggio dell'algoritmo di consenso: i messaggi che portano il numero 1 sono gestiti dall'istanza 1, quelli con il numero 2 dall'istanza 2, e le due istanze non si parlano mai.

Nelle lezioni precedenti i valori proposti al consenso erano numeri, e qui sono insiemi di messaggi. Non fa differenza: il consenso non guarda dentro i suoi valori, e qualunque valore memorizzato in un calcolatore, un insieme compreso, è una stringa di bit, cioè un numero.

### Qual è lo pseudo-codice dell'algoritmo?

\`\`\` Consensus-Based Total Order Broadcast
Implements:
  TotalOrderBroadcast, instance tob.
Uses:
  ReliableBroadcast, instance rb;
  Consensus (multiple instances).

upon event < tob, Init > do
  unordered := ∅;
  delivered := ∅;
  round := 1;
  wait := FALSE;

upon event < tob, Broadcast | m > do
  trigger < rb, Broadcast | m >;

upon event < rb, Deliver | p, m > do
  if m ∉ delivered then
    unordered := unordered ∪ {(p, m)};

upon unordered ≠ ∅ ∧ wait = FALSE do
  wait := TRUE;
  Initialize a new instance c.round of consensus;
  trigger < c.round, Propose | unordered >;

upon event < c.r, Decide | decided > such that r = round do
  forall (s, m) ∈ sort(decided) do      // by the order in the resulting sorted list
    trigger < tob, Deliver | s, m >;
  delivered := delivered ∪ decided;
  unordered := unordered \\ decided;
  round := round + 1;
  wait := FALSE;
\`\`\`

### Che cosa fanno le variabili e gli handler dell'algoritmo?

Lo stato di un processo è fatto di quattro variabili:

- \`unordered\` è l'insieme dei messaggi che sono stati ricevuti e che non hanno ancora un posto nell'ordine. Ogni messaggio è memorizzato con il suo mittente originale, come coppia $(p, m)$. Ha il ruolo dell'insieme dei messaggi in attesa degli altri broadcast.
- \`delivered\` è l'insieme dei messaggi già consegnati. Serve a evitare i duplicati. Il codice vi aggiunge le coppie di \`decided\`, e il test \`m ∉ delivered\` va letto sul messaggio di ogni coppia.
- \`round\` è il numero del round corrente, cioè dell'istanza di consenso che il processo sta eseguendo o sta per avviare.
- \`wait\` è una guardia: vale \`TRUE\` mentre l'istanza del round corrente è in esecuzione, così che il processo proponga una sola volta per round.

Gli handler sono quattro:

1. **Broadcast.** Per inviare $m$ in broadcast in ordine totale, il mittente si limita a far partire il reliable broadcast di $m$. Questo passo diffonde il messaggio nel sistema.
2. **Consegna dal reliable broadcast.** Il messaggio non si può consegnare subito allo strato superiore: se un altro processo sta inviando in broadcast un secondo messaggio nello stesso momento, alcuni processi riceverebbero i due messaggi in un ordine e altri nell'altro. Il messaggio viene messo in \`unordered\`, insieme al suo mittente, a meno che non sia già stato consegnato.
3. **Proposta.** Quando \`unordered\` non è vuoto e nessuna istanza è in esecuzione, il processo pone \`wait\` a \`TRUE\`, avvia l'istanza del round corrente e propone tutto il suo insieme \`unordered\`.
  - I round vengono avviati localmente, quindi i processi non sono sincronizzati: un processo veloce può essere al round 2 mentre uno lento è ancora al round 1, come in Hierarchical Consensus.
  - La condizione di questo handler non è un messaggio ma un predicato sullo stato locale. Quando il predicato diventa vero l'handler è abilitato, ed è lo scheduler a decidere quando viene eseguito davvero: nel frattempo possono arrivare altri messaggi, quindi l'insieme proposto può contenere un messaggio o molti. Quello che conta è che ogni handler sia atomico.
4. **Decisione.** Quando l'istanza del round corrente decide, il processo riceve l'insieme \`decided\`. Per l'agreement del consenso, questo insieme è lo stesso in tutti i processi corretti. Il processo lo ordina con la funzione deterministica \`sort\` e ne consegna i messaggi nell'ordine che ne risulta; poi li aggiunge a \`delivered\`, li toglie da \`unordered\`, passa al round successivo e pone \`wait\` a \`FALSE\`.
  - Come \`sort\` si può usare qualunque funzione deterministica, purché tutti i processi usino la stessa. I messaggi si possono ordinare per l'identificatore del mittente e, fra i messaggi dello stesso mittente, per il contenuto; oppure per il solo contenuto. Il contenuto si può sempre confrontare, perché un messaggio è una stringa di bit, e una stringa di bit si può leggere come un numero.
  - Poiché l'insieme e la regola di ordinamento sono gli stessi per tutti, tutti i processi corretti consegnano i messaggi di un round nello stesso ordine.
  - In generale \`decided\` è diverso dall'insieme locale \`unordered\`, perché il consenso può aver scelto la proposta di un altro processo. Un messaggio che è in \`unordered\` e non in \`decided\` resta dov'è, e verrà proposto di nuovo nel round successivo. Un messaggio che è in \`decided\` e che il processo non ha ancora ricevuto viene consegnato lo stesso; quando il reliable broadcast lo consegna, più tardi, il test su \`delivered\` lo scarta.
  - Se dopo la decisione \`unordered\` non è ancora vuoto, il processo avvia subito il round successivo.

Un processo il cui insieme \`unordered\` è vuoto non propone. Non è un problema. Il messaggio che ha fatto proporre un altro processo corretto viaggia con il reliable broadcast, quindi prima o poi raggiunge anche questo processo. O il processo nel frattempo ha deciso, perché negli algoritmi di consenso del corso un processo può decidere un valore proposto dagli altri, oppure il messaggio entra nel suo \`unordered\`, e anche il processo propone.

### Come procede un'esecuzione dell'algoritmo?

L'esempio delle slide ha quattro processi. Il processo $p_1$ invia in broadcast $m_1$ e il processo $p_4$ invia in broadcast $m_2$, più o meno nello stesso momento. Il reliable broadcast consegna i due messaggi in momenti diversi nei diversi processi; in particolare $m_1$ è molto lento verso $p_2$.

1. **Prime proposte.** Quando viene avviata la prima istanza di consenso, gli insiemi \`unordered\` sono $\\{m_1\\}$ in $p_1$, $\\{m_2\\}$ in $p_2$, $\\{m_1\\}$ in $p_3$ e $\\{m_1, m_2\\}$ in $p_4$. Ogni processo propone il proprio insieme.
2. **Prima decisione.** Il consenso può restituire uno qualunque dei tre insiemi proposti. Supponiamo che restituisca $\\{m_1\\}$: tutti i processi consegnano $m_1$, lo aggiungono a \`delivered\` e lo tolgono da \`unordered\`. Il processo $p_2$ consegna $m_1$ anche se il reliable broadcast non gliel'ha ancora portato. Il messaggio $m_2$ ha perso questo round: resta in \`unordered\` nei processi che lo hanno, e nel frattempo raggiunge gli altri.

![Due diagrammi, uno sopra l'altro, con quattro linee di processo da p1 a p4. In entrambi p1 invia in broadcast m1 e p4 invia in broadcast m2, con frecce verso tutti i processi; la freccia di m1 verso p2 è molto più lunga delle altre. Sopra: una linea verticale tratteggiata attraversa le quattro linee, e su ogni linea un riquadro contiene un insieme: m1 in p1, m2 in p2, m1 in p3, e m1, m2 in p4. Una nota dice: Each process proposes its unordered buffer. Sotto: il riquadro di ogni processo contiene m1, e accanto una spessa freccia azzurra punta verso l'alto. Una nota dice: Consensus return m1 and all processes deliver m1.](l17-example-round1)
Il primo round come è disegnato nelle slide. Sopra, la prima istanza di consenso parte alla linea tratteggiata, e il riquadro di ogni processo è l'insieme \`unordered\` che esso propone. Sotto, il consenso ha restituito $\\{m_1\\}$, scritto nei riquadri, e ogni processo consegna $m_1$ (le spesse frecce azzurre): anche $p_2$, dove la lunga freccia di $m_1$ non è ancora arrivata.

3. **Seconde proposte.** Il processo $p_2$ invia in broadcast un nuovo messaggio, $m_3$, e poco dopo $p_3$ invia in broadcast $m_4$. Quando parte la seconda istanza, gli insiemi \`unordered\` sono $\\{m_2, m_3\\}$ in $p_1$ e in $p_2$, e $\\{m_2\\}$ in $p_3$ e in $p_4$.
4. **Seconda decisione.** Supponiamo che il consenso restituisca $\\{m_2, m_3\\}$. Ogni processo ordina l'insieme nello stesso modo, qui $m_2$ prima di $m_3$, e consegna $m_2$ e poi $m_3$.
5. **Un messaggio in ritardo.** Quando $m_1$ raggiunge finalmente $p_2$ attraverso il reliable broadcast, è già in \`delivered\`, e $p_2$ lo scarta. Il messaggio $m_4$ è ancora in \`unordered\`: lo ordinerà un terzo round.

![Le stesse quattro linee di processo, un diagramma sopra l'altro. In entrambi ogni linea ha una spessa freccia azzurra dove è stato consegnato m1, p2 invia in broadcast m3 e p3 invia in broadcast m4. Sopra: una sottile linea verticale attraversa le quattro linee dopo il broadcast di m3, e su ogni linea un riquadro contiene un insieme: m2, m3 in p1 e in p2, m2 in p3 e in p4. Due note dicono: An instance of consensus is triggered, e Each process proposes its unordered buffer. Sotto: i riquadri sono vuoti, e dopo la linea sottile ogni processo ha altre due spesse frecce azzurre. Una nota dice: Consensus return m2, m3 and all processes deliver m2 and then m3. La lunga freccia di m1 raggiunge p2 dopo queste due frecce.](l17-example-round2)
Il secondo round. Sopra, la seconda istanza parte alla sottile linea verticale, con le proposte scritte nei riquadri: $m_3$ ha raggiunto $p_1$ e non ancora $p_3$ e $p_4$, e $m_4$ viene inviato in broadcast dopo la partenza, quindi non è in nessuna proposta. Sotto, il consenso ha restituito $\\{m_2, m_3\\}$, e ogni processo consegna $m_2$ e poi $m_3$ (le due nuove frecce azzurre); la slide lascia vuoti i riquadri, e disegna il broadcast di $m_4$ più a destra, per fare posto alle frecce. La lunga freccia di $m_1$ raggiunge $p_2$ solo adesso.

L'ordine prodotto dall'algoritmo non ha nulla a che fare con l'ordine in cui i messaggi sono stati inviati in broadcast. Supponiamo che $m_1$ e $m_2$ fossero stati inviati dallo stesso processo, $m_1$ per primo: se $m_2$ viaggia più veloce, la prima istanza di consenso può decidere $\\{m_2\\}$, e ogni processo consegna $m_2$ prima di $m_1$. L'ordine è totale, e viola l'ordine FIFO, quindi anche l'ordine causale.

### Perché ogni messaggio di un mittente corretto prima o poi viene consegnato?

Un messaggio può perdere un round, come $m_2$ nell'esempio, e nel codice nulla sembra impedirgli di perdere ogni round. Lo impedisce il reliable broadcast.

Sia $m$ un messaggio inviato in broadcast da un processo corretto, in un sistema con quattro processi in cui gli altri processi continuano a inviare in broadcast messaggi propri. Il reliable broadcast porta $m$ ai processi corretti uno dopo l'altro.

1. Quando un solo processo ha $m$ in \`unordered\`, una sola proposta contiene $m$: il consenso può scegliere un'altra proposta, e $m$ non viene consegnato.
2. Il processo tiene $m$ in \`unordered\`, e lo propone di nuovo nel round successivo. Nel frattempo $m$ ha raggiunto un secondo processo: due proposte contengono $m$, e il consenso può ancora sceglierne una terza.
3. Lo stesso può accadere con tre proposte su quattro.
4. Quando tutti i processi hanno $m$ in \`unordered\`, ogni proposta contiene $m$. Per la validity del consenso la decisione è uno degli insiemi proposti, quindi qualunque insieme venga scelto, contiene $m$: il messaggio viene consegnato.

L'argomento generale è lo stesso. Se $m$ non viene mai scelto, non esce mai da \`unordered\`; per la validity e l'agreement del reliable broadcast ogni processo corretto lo riceve; e una volta che i processi guasti sono andati in crash, tutte le proposte di un round vengono da processi corretti e contengono $m$. Lo stesso argomento mostra che l'algoritmo non può bloccarsi con un solo processo che propone mentre gli altri non hanno nulla da proporre: un messaggio che è in \`unordered\` in un processo corretto prima o poi è in \`unordered\` in tutti.

## La dimostrazione di correttezza

### Perché no creation e no duplication sono soddisfatte?

**No creation.** Un messaggio può entrare nell'algoritmo solo in due punti.

- Alla consegna dal reliable broadcast. Un messaggio inventato qui violerebbe la proprietà di no creation del reliable broadcast.
- Nell'insieme \`decided\` restituito dal consenso. Per la validity del consenso l'insieme deciso è stato proposto da qualche processo, e un processo propone il suo insieme \`unordered\`, che contiene solo messaggi consegnati dal reliable broadcast.

**No duplication.** Supponiamo per assurdo che un processo consegni un messaggio $m$ due volte.

1. Non può accadere nello stesso round: \`decided\` è un insieme, e un insieme non contiene due volte lo stesso elemento.
2. Quindi $m$ è negli insiemi decisi di due round diversi, $r$ e $r'$ con $r' > r$.
3. Per la validity del consenso, l'insieme deciso nel round $r'$ è stato proposto da qualche processo $p$: all'inizio del suo round $r'$, il processo $p$ aveva $m$ in \`unordered\`.
4. Ma $p$ è passato per il round $r$ prima del round $r'$, e alla fine del round $r$ ha messo $m$ in \`delivered\` e lo ha tolto da \`unordered\`. Per proporre $m$ nel round $r'$ deve averlo inserito di nuovo nel frattempo.
5. Questo è impossibile: l'inserimento in \`unordered\` è protetto dal test su \`delivered\`.

Il passo 4 dà per scontato che $p$ abbia deciso nel round $r$ lo stesso insieme del processo che consegna $m$. È vero se $p$ è corretto, o se il consenso è uniforme.

### Perché l'agreement è soddisfatta?

Supponiamo che un processo corretto $p_0$ consegni $m$ nel round $r$. Allora $m$ è nell'insieme deciso dall'istanza di consenso del round $r$. Se un altro processo corretto $p_1$ non avesse $m$ nel suo insieme deciso del round $r$, due processi corretti avrebbero deciso due insiemi diversi nella stessa istanza, contro l'agreement del consenso. Quindi $m$ è nell'insieme deciso del round $r$ di ogni processo corretto, e ogni processo corretto lo consegna.

### Perché il total order è soddisfatto?

Si prendano due messaggi $m$ e $m'$ e due processi corretti che li consegnano entrambi. Ci sono due casi.

- **I due messaggi sono consegnati nello stesso round.** Per l'agreement del consenso l'insieme deciso di quel round è lo stesso nei due processi, quindi entrambi i messaggi sono consegnati in quel round in entrambi. Il loro ordine è fissato dalla funzione \`sort\`, che è deterministica: è lo stesso nei due processi.
- **I due messaggi sono consegnati in due round diversi**, $m$ nel round $r$ e $m'$ nel round $r' > r$ in uno dei processi. Per l'agreement del consenso anche l'altro processo consegna $m$ nel round $r$ e $m'$ nel round $r'$. Ogni processo attraversa i round in ordine crescente, quindi entrambi consegnano $m$ prima di $m'$.

Dentro un round l'ordine è deciso dalla funzione di ordinamento; fra un round e l'altro, dal consenso.

## Varianti dell'algoritmo

### Perché all'algoritmo serve un broadcast?

Un reliable broadcast costa almeno $N$ messaggi per ogni messaggio, e fino a $N^2$ con l'algoritmo eager. Si consideri questa modifica, pensata per risparmiarli: quando un processo vuole inviare $m$ in broadcast, non manda $m$ a nessuno; mette la coppia $(\\mathit{self}, m)$ direttamente nel proprio insieme \`unordered\`. L'insieme viene proposto al consenso, e il consenso, che comunica dietro le quinte, farà conoscere il messaggio a tutti quando decide.

L'algoritmo modificato non perde messaggi: una proposta che non viene scelta resta in \`unordered\` e viene proposta di nuovo. Ma viola la validity, anche senza alcun crash. Bastano due processi:

1. $p_1$ vuole inviare in broadcast $m_1$ e $p_2$ vuole inviare in broadcast $m_2$. Nel round 1 $p_1$ propone $\\{m_1\\}$ e $p_2$ propone $\\{m_2\\}$. Il consenso sceglie $\\{m_2\\}$: entrambi consegnano $m_2$.
2. Nel round 2 $p_1$ propone di nuovo $\\{m_1\\}$. Nel frattempo $p_2$ vuole inviare in broadcast $m_3$, e propone $\\{m_3\\}$. Il consenso sceglie $\\{m_3\\}$.
3. Nel round 3 $p_1$ propone $\\{m_1\\}$ e $p_2$ propone $\\{m_4\\}$, e così via.

Nulla obbliga il consenso a scegliere, prima o poi, la proposta del processo che propone sempre lo stesso insieme: il numero di round che $m_1$ deve aspettare non è limitato, e può essere infinito. Il processo $p_1$ è corretto, e non consegna mai il proprio messaggio.

Con il broadcast, la prima cosa che $p_1$ fa è dire a tutti di mettere $m_1$ nelle loro proposte. Il broadcast può metterci molto, ma raggiunge $p_2$; da quel momento anche $p_2$ propone insiemi che contengono $m_1$, per esempio $\\{m_1, m_{600}\\}$, e qualunque proposta il consenso scelga, contiene $m_1$. È l'argomento visto sopra per la validity: lo scopo del broadcast è garantire che ci sarà un round in cui ogni proposta contiene il messaggio. Se $m_1$ è fortunato e viene scelto prima di quel round, viene consegnato prima, e quando il broadcast lo consegna più tardi, il test su \`delivered\` lo scarta.

### L'algoritmo è ancora corretto con un best-effort broadcast al posto del reliable broadcast?

Con un best-effort broadcast, un messaggio il cui mittente va in crash durante il broadcast può raggiungere alcuni processi e non gli altri. Supponiamo che $m_1$ sia in \`unordered\` in alcuni processi corretti e che non arriverà mai agli altri. Le proposte che contengono $m_1$ possono perdere ogni round, quindi $m_1$ può non essere mai consegnato; oppure una di esse può essere scelta in qualche round.

- Se $m_1$ non viene mai consegnato, nessuna proprietà è violata. La validity protegge solo i messaggi dei mittenti corretti, e un messaggio che raggiunge solo una parte dei processi corretti ha un mittente guasto: con un mittente corretto, il best-effort broadcast raggiunge tutti i processi corretti, e l'argomento per la validity vale come prima.
- Se viene deciso un insieme che contiene $m_1$, ogni processo corretto consegna $m_1$, compresi quelli che non l'hanno mai ricevuto: le consegne seguono gli insiemi decisi, non il broadcast. L'agreement è garantita dal consenso.

Quindi, almeno da questo punto di vista, sostituire il reliable broadcast con un best-effort broadcast non viola alcuna proprietà: ciò di cui l'algoritmo ha bisogno dal broadcast è che i messaggi dei mittenti corretti raggiungano tutti i processi corretti.

### Quale ordine totale realizza l'algoritmo, con consenso e broadcast uniformi o non uniformi?

Le dimostrazioni viste riguardano i processi corretti, quindi stabiliscono la specifica regolare. Se l'algoritmo soddisfi anche quella uniforme dipende dai suoi due componenti, e la risposta è che conta solo il consenso:

| Reliable broadcast | Con uniform consensus | Con consenso non uniforme |
|---|---|---|
| Uniforme | ordine totale uniforme | ordine totale non uniforme |
| Non uniforme (regolare) | ordine totale uniforme | ordine totale non uniforme |

**Consenso non uniforme.** In un consenso non uniforme un processo che sta per andare in crash può decidere un valore diverso da quello deciso dai processi corretti. In Hierarchical Consensus, per esempio, il primo leader decide la propria proposta, e se va in crash prima che la sua decisione raggiunga qualcuno, il leader successivo fa decidere agli altri un altro valore. Si consideri un'esecuzione con tre processi, in cui $p_1$ è quello guasto:

1. $p_1$ invia in broadcast $m_1$ e $p_2$ invia in broadcast $m_2$. Il messaggio $m_2$ è veloce e raggiunge tutti; $m_1$ è lento, e per il momento lo ha solo $p_1$.
2. Parte il round 1: $p_1$ propone $\\{m_1, m_2\\}$, mentre $p_2$ e $p_3$ propongono $\\{m_2\\}$.
3. $p_1$ decide la propria proposta, la ordina, consegna $m_1$ e poi $m_2$, e va in crash.
4. $p_2$ e $p_3$ non hanno visto la decisione di $p_1$. Completano l'istanza per conto loro e decidono $\\{m_2\\}$: entrambi consegnano $m_2$.
5. Nel frattempo $m_1$ ha raggiunto $p_2$ e $p_3$, troppo tardi per entrare nelle loro proposte del round 1. Nel round 2 entrambi propongono $\\{m_1\\}$, e consegnano $m_1$.

![Tre linee di processo. p2 invia in broadcast m2, e due frecce corte lo portano a p1 e a p3. Poi p1 invia in broadcast m1, in blu: le sue due frecce sono lunghe, e raggiungono p2 e p3 molto più tardi. Una linea verticale tratteggiata con la scritta round 1 attraversa le tre linee; accanto, l'insieme m1, m2 in p1, e l'insieme m2 in p2 e in p3. Su p1 due frecce rosse puntano verso l'alto, segnate m1 e m2, e subito dopo la linea finisce con una stella. Più tardi, su p2 e su p3, una freccia punta verso l'alto, segnata m2. Una seconda linea tratteggiata, con la scritta round 2, attraversa solo p2 e p3, con accanto l'insieme m1 in entrambi; poi su ognuno dei due una freccia punta verso l'alto, segnata m1.](l17-non-uniform)
L'esecuzione in un diagramma; l'insieme scritto accanto a una linea tratteggiata è la proposta del processo in quel round, e una freccia che punta verso l'alto è una consegna. Il processo guasto $p_1$ decide la propria proposta, consegna $m_1$ e poi $m_2$ (in rosso) e va in crash (la stella). Il messaggio $m_1$, in blu, raggiunge $p_2$ e $p_3$ quando hanno già proposto: decidono $\\{m_2\\}$ nel round 1 e $\\{m_1\\}$ nel round 2, e consegnano i due messaggi nell'ordine opposto.

I processi corretti consegnano $m_2$ e poi $m_1$, nello stesso ordine: la specifica regolare è soddisfatta. Ma $p_1$ ha consegnato $m_1$ prima di $m_2$: lo uniform total order è violato. Uno uniform reliable broadcast non aiuta. In questa esecuzione ogni messaggio che il broadcast consegna a $p_1$ viene consegnato anche ai processi corretti, quindi il broadcast si comporta già come uno uniforme, e la violazione c'è lo stesso: basta la lentezza di $m_1$.

**Uniform consensus.** In uno uniform consensus non ci sono due processi che decidono in modo diverso, corretti o guasti che siano. Un processo consegna solo i messaggi degli insiemi decisi, un round dopo l'altro, e l'insieme deciso di ogni round ora è lo stesso per ogni processo che decide in quel round: o un processo decide, e allora decide come gli altri, o va in crash prima di decidere, e allora in quel round non consegna nulla. Quindi un processo che va in crash ha consegnato, fino a quel momento, ciò che consegnano i processi corretti, nello stesso ordine, e si è fermato a un certo punto: la sua sequenza è un prefisso della loro. Questo dà uniform agreement e uniform total order, con un reliable broadcast soltanto regolare; un broadcast più forte non può peggiorare le cose, quindi il risultato è uniforme anche con un broadcast uniforme. Per ottenere uno uniform total order broadcast basta eseguire lo stesso algoritmo su uno uniform consensus.

### Un consenso non uniforme è possibile in ogni modello di sistema?

No. Gli algoritmi non uniformi appartengono ai modelli in cui è disponibile un perfect failure detector, dove un processo andato in crash si distingue con certezza da uno lento. In un sistema sincrono prima o poi, il modello di Paxos, ogni algoritmo di consenso è uniforme: una variante non uniforme non può esistere. La lezione dà solo l'intuizione della dimostrazione.

Supponiamo che un algoritmo abbia un'esecuzione in cui un processo $p$ decide un valore e va in crash, e gli altri processi decidono un valore diverso. Finché il sistema non diventa sincrono, un processo in crash e uno lento non si possono distinguere, quindi c'è una seconda esecuzione in cui $p$ non va in crash: i suoi messaggi sono soltanto ritardati abbastanza a lungo, come se una partizione separasse $p$ dagli altri. Gli altri processi osservano esattamente ciò che hanno osservato nella prima esecuzione, e decidono come hanno fatto lì; anche il processo $p$ decide come prima. Ma ora $p$ è corretto, e due processi corretti hanno deciso in modo diverso: l'algoritmo viola anche l'agreement semplice, quindi non è un algoritmo di consenso.

Quindi in un sistema sincrono prima o poi il consenso che sta sotto il total order broadcast è per forza uniforme, e il total order broadcast costruito su di esso è uniforme.

## Total order broadcast e consenso sono equivalenti

### Come si realizza il consenso con un total order broadcast?

Supponiamo che qualcuno ci dia un modulo di total order broadcast di cui è garantita la correttezza, e nient'altro: il sistema è asincrono, i processi possono andare in crash, e non se ne sa altro. Il consenso si realizza in poche righe. Ogni processo invia la sua proposta con il total order broadcast, e decide il primo valore che il total order broadcast consegna.

\`\`\` Consensus on total order broadcast
Implements:
  Consensus, instance c.
Uses:
  TotalOrderBroadcast, instance tob.

upon event < c, Init > do
  first := TRUE;

upon event < c, Propose | v > do
  trigger < tob, Broadcast | v >;

upon event < tob, Deliver | p, v > do
  if first = TRUE then
    first := FALSE;
    trigger < c, Decide | v >;
\`\`\`

- **Termination:** un processo corretto che propone invia in broadcast il suo valore; per la validity lo consegna, e per l'agreement tutti i processi corretti lo consegnano. Quindi ogni processo corretto consegna almeno un messaggio, e decide.
- **Validity:** per la no creation, un valore consegnato è stato inviato in broadcast, cioè proposto, da qualche processo.
- **Integrity:** la variabile \`first\` fa decidere un processo una volta sola. Senza di essa, un processo deciderebbe di nuovo a ogni consegna.
- **Agreement:** tutti i processi corretti consegnano i messaggi nello stesso ordine, quindi il primo messaggio è lo stesso per tutti. Non può accadere che qualcuno decida $1$ e qualcun altro decida $5$.

Se il total order broadcast è uniforme, e un processo guasto consegna un prefisso della sequenza comune come nell'algoritmo di questa lezione, il primo messaggio è lo stesso anche per i processi guasti, e il consenso è uniforme.

Tutto ciò che serve a risolvere il consenso è dentro il modulo: non è stata aggiunta alcuna ipotesi sulla sincronia, sui failure detector o sul numero di crash. È questo che significa incapsulamento.

L'esercizio mostra anche come va descritto un algoritmo. La frase "ogni processo invia la sua proposta in broadcast in ordine totale e decide il primo messaggio che consegna" è una risposta completa: non è ambigua, e da essa si può ricostruire lo pseudo-codice.

### Il total order broadcast si può realizzare in un sistema asincrono?

Le due astrazioni sono equivalenti: con il consenso e un reliable broadcast si costruisce il total order broadcast, come ha mostrato questa lezione, e con il total order broadcast si costruisce il consenso. Chi sa risolvere un problema sa risolvere l'altro, e chi non può risolverne uno non può risolvere l'altro.

Si consideri allora un sistema asincrono con dieci processi, di cui uno può andare in crash. Lì il total order broadcast non si può realizzare. Se esistesse un algoritmo per farlo, la costruzione appena vista lo trasformerebbe in un algoritmo di consenso per un sistema asincrono con un crash, e il teorema FLP (Fischer, Lynch e Paterson, lezione 15) dice che un algoritmo del genere non esiste.

## Esercizi

### Come si modifica l'algoritmo per consegnare in un ordine totale che sia anche causale?

Le slide lo lasciano come esercizio, segnato come difficile; la lezione aggiunge un suggerimento con tre ingredienti.

- **I vector clock.** La causalità va rappresentata da qualche parte: ogni messaggio porta con sé un vector clock, come nel Waiting Causal Broadcast (lezione 9).
- **La funzione di ordinamento e i round** continuano a ordinare i messaggi concorrenti: due messaggi concorrenti decisi nello stesso round sono ordinati da \`sort\`, e due messaggi concorrenti decisi in round diversi sono ordinati dai round.
- **Una coda prima della consegna.** I messaggi di un insieme deciso non vengono consegnati direttamente nell'handler della decisione. Vengono messi in una coda, e un messaggio esce dalla coda solo quando il suo vector clock dice che i messaggi che lo precedono causalmente sono stati consegnati, come fa il Waiting Causal Broadcast con i suoi messaggi in attesa.

L'ordine resta totale perché ogni processo mette nella coda gli stessi insiemi nello stesso ordine, e ne toglie i messaggi con la stessa regola deterministica.

### Come si realizza la mutua esclusione con un total order broadcast, se nessun processo va in crash?

L'esercizio chiede di mostrare che una qualunque realizzazione del total order broadcast basta a costruire un algoritmo di mutua esclusione che non tollera guasti ($f = 0$). L'astrazione è quella della lezione 5: un processo richiede la sezione critica, la ottiene e la rilascia.

L'idea è che il total order broadcast dà a tutti i processi la stessa coda di richieste.

1. Un processo che vuole entrare nella sezione critica invia una richiesta con il total order broadcast.
2. Ogni processo tiene una lista, e vi aggiunge in coda ogni richiesta quando la richiesta viene consegnata. Anche se tre processi inviano le loro richieste nello stesso momento, le tre richieste sono consegnate ovunque nello stesso ordine, quindi la lista è la stessa in tutti i processi.
3. Un processo entra nella sezione critica quando la propria richiesta è in testa alla sua lista.
4. Un processo che esce dalla sezione critica invia in broadcast un rilascio. Il rilascio non ha bisogno di essere ordinato: va bene un broadcast qualunque, anche uno best-effort.
5. Un processo che riceve un rilascio non scarta alla cieca la testa della sua lista. Memorizza il rilascio in un insieme, e toglie la testa della lista quando il rilascio di quella richiesta è nell'insieme; poi toglie anche il rilascio. In questo modo un rilascio che arriva in anticipo, quando il processo ha ancora in testa una richiesta più vecchia, non va perso.

La mutua esclusione vale perché la lista è la stessa per tutti. Se un processo è nella sezione critica, la sua richiesta è in testa alla sua lista; in ogni altro processo la testa è quella stessa richiesta o una più vecchia, mai una successiva, perché una richiesta lascia la testa solo dopo il suo rilascio. Quindi nessun altro processo vede in testa la propria richiesta. I processi possono essere sfasati: un processo lento può avere ancora in testa una richiesta che gli altri hanno già tolto, e un secondo rilascio può raggiungerlo prima del primo. Non si rompe nulla: i rilasci aspettano nell'insieme, ognuno cancella la sua richiesta quando la richiesta è in testa, e il processo si rimette in pari.

Una richiesta deve essere distinguibile dalle richieste precedenti dello stesso processo. Altrimenti un processo che esce dalla sezione critica e la chiede di nuovo potrebbe scambiare la sua vecchia richiesta, ancora in testa alla sua lista, per quella nuova. Basta numerare le richieste di ogni processo, e scrivere il numero nella richiesta e nel suo rilascio.

### Come tollera i crash l'algoritmo, con un perfect failure detector?

Il problema è un processo che va in crash mentre la sua richiesta è nella lista: quando la richiesta arriva in testa, nessuno la rilascerà mai, e tutti gli altri aspettano per sempre. Con un perfect failure detector $\\mathcal{P}$ la correzione è breve. Ogni processo tiene l'insieme dei processi di cui ha rilevato il crash, e toglie la testa della lista anche quando la richiesta in testa appartiene a un processo in crash. Non è necessario ripulire tutta la lista: le richieste dei processi in crash vengono tolte una alla volta, quando arrivano in testa. Alla testa possono quindi accadere due cose: o il suo proprietario rilascia la sezione critica, o il suo proprietario va in crash.

Il total order broadcast ora deve essere uniforme. Con uno regolare, un processo che sta per andare in crash potrebbe consegnare le richieste in un ordine diverso da quello dei processi corretti, vedere in testa la propria richiesta ed entrare nella sezione critica mentre dentro c'è un processo corretto.

\`\`\` Mutual exclusion on uniform total order broadcast
Implements:
  MutualExclusion, instance me.
Uses:
  UniformTotalOrderBroadcast, instance utob;
  BestEffortBroadcast, instance beb;
  PerfectFailureDetector, instance P.

upon event < me, Init > do
  requests := [];           // the list of the requests, in the order of delivery
  released := ∅;
  crashed := ∅;
  sn := 0;                  // the number of my last request
  state := IDLE;            // IDLE, WAITING or INSIDE

upon event < me, Request > such that state = IDLE do
  state := WAITING;
  sn := sn + 1;
  trigger < utob, Broadcast | [REQUEST, sn] >;

upon event < utob, Deliver | p, [REQUEST, k] > do
  append(requests, (p, k));

upon state = WAITING ∧ head(requests) = (self, sn) do
  state := INSIDE;
  trigger < me, Grant >;

upon event < me, Release > such that state = INSIDE do
  state := IDLE;
  trigger < beb, Broadcast | [RELEASE, sn] >;

upon event < beb, Deliver | p, [RELEASE, k] > do
  released := released ∪ {(p, k)};

upon event < P, Crash | p > do
  crashed := crashed ∪ {p};

upon requests ≠ [] ∧ (head(requests) ∈ released ∨ owner(head(requests)) ∈ crashed) do
  released := released \\ {head(requests)};
  remove the head of requests;
\`\`\`

La variabile \`state\` dice se il processo è fuori dalla sezione critica, in attesa di entrarvi o dentro, e \`sn\` numera le sue richieste. L'ultimo handler è l'unico che toglie una richiesta: scatta quando la richiesta in testa è stata rilasciata, o quando \`owner\`, il processo che l'ha emessa, è andato in crash. Senza l'handler dei crash e con un total order broadcast regolare, lo stesso codice è l'algoritmo dell'esercizio precedente.

La strong accuracy di $\\mathcal{P}$ garantisce che la testa venga tolta solo se il suo proprietario ha rilasciato la sezione critica o è davvero andato in crash, quindi la mutua esclusione è preservata. La strong completeness garantisce che la richiesta di un processo in crash non blocchi la lista per sempre, quindi ogni richiesta di un processo corretto arriva in testa.
`;export{e as default};