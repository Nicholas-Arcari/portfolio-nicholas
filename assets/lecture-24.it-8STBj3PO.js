var e=`La Lezione 24 si chiede come il testing che ogni progetto già paga possa servire alla programmazione sicura. Passa in rassegna otto tipi di test, più o meno nell'ordine del processo di sviluppo, e per ciascuno dice che cosa può scoprire dal punto di vista della sicurezza: il **test di scenario** (scenario testing) verifica con abuse case e misuse case che i requisiti prevedano gli attacchi; il **test della specifica** (specification testing) dimostra che la specifica stessa è completa e corretta; il **test in linea** (in-line testing) controlla gli invarianti con le asserzioni mentre il programma gira, con costi che di solito lo fanno sparire dal codice in esercizio; il **test di unità** (unit testing) è il posto per gli errori di basso livello come i buffer overflow; il **test dell'interazione umana** (human interaction testing) guarda come l'interfaccia utente porta gli utenti alle decisioni di sicurezza; il **test di integrazione** (integration testing) trova componenti che non sono d'accordo su chi fa l'autenticazione e il controllo degli accessi; il **test di accettazione** (acceptance testing) mette al comando il cliente, o un revisore di cui il cliente si fida; il **test finale** (final testing) dà in pasto all'intero programma input casuali o generati da una grammatica (fault injection), ed è da qui che nasce il fuzzing, l'argomento della Lezione 25. Quattro slide di domande (4, 8, 14 e 15) verificano i punti principali; dove la slide non dà la risposta, la danno gli appunti. Le slide sono 15.

## Il testing nella programmazione sicura (pagine 1-2)

### Slide 1 · Frontespizio

> **Security in Software Applications**
>
> Testing

### Slide 2 · Testing

> - Testing is a costly part of development efforts
> - How are these testing efforts used in secure programming?
>   - Scenario testing
>   - Specification testing
>   - In-line testing
>   - Unit testing
>   - Integration testing
>   - Human interaction testing
>   - Final testing
>   - Acceptance testing

**Approfondimento.** Il testing è costoso: secondo la stima classica di Glenford Myers (*The Art of Software Testing*, 1979) richiede circa metà del tempo trascorso e più di metà del costo di un progetto. Visto che lo sforzo si fa comunque, la domanda della lezione è come farlo rendere anche per la sicurezza, aggiungendo controlli di sicurezza a ogni tipo di test che il progetto già esegue invece di trattare la sicurezza come una fase separata alla fine.

- Gli otto tipi seguono il ciclo di vita: gli scenari controllano i **requisiti**, il test della specifica controlla la **progettazione**, i test in linea e di unità controllano il **codice**, il test di integrazione e quello dell'interazione umana controllano come le parti, e le persone, **lavorano insieme**, e i test finale e di accettazione controllano il **prodotto finito**. È il quadro della Lezione 1, slide 45, dove le attività di sicurezza sono agganciate ai piani di test e ai test con i loro risultati, e del testing di sicurezza basato sul rischio della Lezione 15, slide 40-41, che dovrebbe cominciare a livello di unità e proseguire fino alla fine.
- Nell'elenco il test finale viene prima del test di accettazione, l'ordine in cui avvengono; le slide poi presentano l'interazione umana (slide 10) prima dell'integrazione (slide 11), e l'accettazione (slide 12) prima del test finale (slide 13).
- Ciò che hanno in comune, dal punto di vista della sicurezza, è il bisogno di verificare ciò che il sistema **non** deve fare, che il testing normale tende a dimenticare (Lezione 1, slide 32; Lezione 6, slide 23): i casi di test negativi della Lezione 25, slide 7-9.

## Test di scenario e test della specifica (pagine 3-5)

### Slide 3 · Scenario Testing

> - Used to ensure that requirements capture is complete and consistent
> - Validation effort
> - Example: Abuse and Misuse cases (UML)
>   - If I were a hacker, what would I try?
>     - Identify trust relationships and attack them
>     - Which resources are open to me? How can they be abused?
>     - Are there insecure defaults or things that could easily be misconfigured or badly coded?

**Approfondimento.** Il **test di scenario** ripercorre storie concrete di come verrà usato il sistema (i casi d'uso) e le confronta con i requisiti: ogni passo è coperto da qualche requisito (*complete*), e i requisiti non si contraddicono mai (*consistent*)? È un lavoro di **validazione** nel senso di Barry Boehm: la validazione chiede "are we building the right product?" (il prodotto giusto), la verifica "are we building the product right?" (il prodotto nel modo giusto). Non serve codice, quindi lo si può fare appena esistono i requisiti, quando gli errori costano meno da correggere.

- Per la sicurezza gli scenari si scrivono dal lato dell'attaccante. I **misuse case** (Sindre e Opdahl, dal 2000) estendono i diagrammi dei casi d'uso UML con un *misuser* e le azioni che vuole compiere, disegnati in nero, con collegamenti "threatens" e "mitigates" verso i casi d'uso normali; gli **abuse case** (McDermott e Fox, 1999) sono la stessa idea, e sono gli "anti-requisiti" della Lezione 15, slide 42-44.
- Le tre domande sono una checklist per pensare come un attaccante:
  - *Relazioni di fiducia*: chi si fida di chi, e su quale base? Un'applicazione web si fida del suo database, un server si fida dei controlli fatti nel JavaScript del client, un servizio si fida di ogni macchina della rete interna. L'attaccante prende di mira la parte fidata, o si spaccia per lei.
  - *Risorse aperte*: tutto ciò che un estraneo può raggiungere (porte di rete, moduli di upload, API, file che il programma legge, variabili d'ambiente) è superficie d'attacco (Lezione 10, slide 28-30).
  - *Impostazioni predefinite insicure e configurazioni facili da sbagliare*: password predefinite, modalità di debug lasciate attive, diritti di accesso permissivi (i servizi di Windows XP della Lezione 23, slide 9-10). "Security Misconfiguration" è una categoria a sé nella OWASP Top 10.

### Slide 4 · Question

> - Scenario testing requires from the tester:
>   - a) A solid understanding of the programming language
>   - b) An imagination and inventiveness for possible risks
>   - c) Experience being a cracker and "owning" hosts

**Approfondimento.** La slide non dà la risposta; quella attesa è la **b)**. Il test di scenario lavora sui requisiti e sui casi d'uso, prima del codice o indipendentemente da esso, quindi conoscere il linguaggio di programmazione (a) è la competenza dei test a livello di codice (test in linea e di unità, slide 6-9). Ciò che serve è la capacità di immaginare che cosa potrebbe andare storto e che cosa tenterebbe un attaccante, la domanda "If I were a hacker, what would I try?" della slide 3. Aver davvero violato delle macchine (c; "owning" un host è il gergo dei cracker per prenderne il controllo completo) può aiutare, ma non è richiesto, e attaccare sistemi senza autorizzazione è un reato: la competenza è pensare come un attaccante, non esserlo.

### Slide 5 · Specification Testing

> - Prove the completeness and correctness of the specification
>   - Formal proof
>   - Symbolic execution
> - This is usually done only for high-assurance efforts
> - Many networking protocols lacked specification testing for security and were riddled with vulnerabilities
>   - Making your own (secure) communication protocols is not trivial!

**Approfondimento.** Il **test della specifica** verifica il progetto invece del codice: la specifica è scritta in un linguaggio preciso, di solito formale, e si dimostra che è *completa* (dice che cosa succede in ogni caso) e *corretta* (ogni comportamento che permette soddisfa i requisiti di sicurezza).

- *Dimostrazione formale*: un dimostratore di teoremi (Coq, Isabelle) o un model checker esplora la specifica e dimostra la proprietà oppure produce un controesempio. Per i protocolli di sicurezza ci sono strumenti dedicati come ProVerif e Tamarin, che modellano un attaccante che controlla la rete.
- *Esecuzione simbolica*: la specifica (o un suo modello) viene eseguita su valori simbolici invece che concreti, così una sola esecuzione copre un'intera classe di input (Lezione 7; Lezione 25, slide 20-23).
- *Solo per i sistemi ad alta garanzia* (high assurance): lo sforzo è grande, quindi lo si spende dove i guasti sono inaccettabili: i livelli più alti dei Common Criteria richiedono un progetto verificato formalmente, ed esistono sistemi interamente verificati come il microkernel seL4.
- *Protocolli*: l'esempio classico è il protocollo a chiave pubblica di Needham-Schroeder (1978), ritenuto sicuro per 17 anni finché Gavin Lowe non trovò un attacco man-in-the-middle nel 1995, con un model checker. Anche una dimostrazione vale quanto il suo modello: il four-way handshake di WPA2 aveva una dimostrazione di sicurezza, ma l'attacco KRACK (2017) lo violò reinstallando una chiave già usata, un passo che il modello non considerava. TLS 1.3, invece, fu analizzato formalmente mentre veniva progettato. Da qui l'ultima riga: non progettare in proprio protocolli di sicurezza, così come non si scrive in proprio la crittografia; usare quelli standard e già analizzati.

## Test in linea e test di unità (pagine 6-9)

### Slide 6 · In-line Testing

> - Execution testing
>   - e.g., ASSERT
> - Verify that the internal state of the software is:
>   - allowed (by the security policies)
>   - expected
>   - self-consistent
> - Verify invariants and rules
>   - "Manual" model checking

**Approfondimento.** Il **test in linea** mette i test dentro il programma: controlli che girano durante l'esecuzione e la fermano appena il suo stato è sbagliato. Lo strumento di base è l'asserzione (\`assert\` in C, Java e Python), insieme alle sue forme più ricche: precondizioni, postcondizioni e invarianti di classe (il design by contract, le annotazioni della Lezione 25, slide 5).

- I tre tipi di stato da controllare:
  - *permesso dalle politiche di sicurezza*: per esempio, prima di un'operazione privilegiata, che l'utente corrente sia stato autenticato e autorizzato;
  - *atteso*: ciò che il programmatore presume in quel punto, per esempio un indice entro i limiti del buffer prima di una copia, \`assert(len <= sizeof(buf));\`, o un puntatore non nullo;
  - *coerente con sé stesso*: strutture dati coerenti al loro interno, per esempio un campo lunghezza uguale alla lunghezza reale dei dati, o un saldo uguale alla somma delle transazioni.
- *Invarianti e regole*: proprietà che devono valere in ogni stato, come "la sessione è in uno degli stati del protocollo" o "nessun conto ha un saldo negativo".
- *Model checking "manuale"*: un model checker verifica automaticamente che una proprietà valga in **ogni** stato raggiungibile di un modello. Le asserzioni controllano lo stesso tipo di proprietà, ma solo negli stati che i test raggiungono davvero, e solo dove il programmatore ha pensato di metterle: un model checking fatto a mano e in parte. Gli svantaggi seguono nella prossima slide.

### Slide 7 · Disadvantages of Inline Testing

> - Usually turned off in deployed applications (e.g., Java)
>   - Verifying invariants can incur significant overhead
>   - Errors may not be user-friendly
>   - Data integrity could be compromised
> - Need to cover as much code as possible
>   - *"No run == no bug"* (D. Engler)
>   - Manual placement of ASSERTs and tests may miss violations
> - Some rules and assumptions difficult to test
> - Will not help if execution is transferred successfully to malicious code

**Approfondimento.** Quattro limiti del test in linea.

- **Disattivato in produzione.** Le asserzioni Java sono disabilitate a meno che il programma non venga avviato con \`java -ea\`; in C, \`assert\` sparisce quando il programma viene compilato con \`-DNDEBUG\`, come lo sono di solito le build di rilascio; Python le elimina con \`-O\`. Le ragioni sono le tre della slide: controllare gli invarianti costa tempo; un'asserzione fallita ferma il programma con un messaggio pensato per lo sviluppatore, non per l'utente; e fermarsi a metà di un'operazione può lasciare file o database aggiornati a metà. La regola pratica per la sicurezza: **mai usare le asserzioni per i controlli di sicurezza** (validazione dell'input, autorizzazione), perché nel programma in esercizio non ci sono. Gli analizzatori statici lo segnalano (per esempio il controllo "assert used" di Bandit per Python).
- **Si controlla solo il codice eseguito.** Un'asserzione su un percorso che nessun test esegue non scatta mai: "No run == no bug", nelle parole di Dawson Engler (Stanford, cofondatore di Coverity), un pioniere della ricerca statica dei bug, che controlla tutti i percorsi senza eseguirli (Lezione 7, slide 14-20). I test devono coprire quanto più codice possibile (Lezione 25, slide 3), e le asserzioni messe a mano possono semplicemente mancare là dove avviene la violazione.
- **Alcune proprietà non si possono asserire.** Un'asserzione guarda uno stato di un'esecuzione. Proprietà come la non interferenza (Lezione 20), che confronta due esecuzioni, l'assenza di canali laterali temporali o "nessun altro codice legge mai questa chiave" non si possono scrivere come un controllo sullo stato corrente.
- **Inutile una volta che l'attaccante ha il controllo.** Se un buffer overflow permette all'attaccante di eseguire codice iniettato o una catena di codice esistente (Lezione 3; Lezione 8), le asserzioni del programma semplicemente non vengono eseguite: proteggono la logica del programma, non la macchina.

### Slide 8 · Question

> - Inline testing is useful for security because it:
>   - a) Allows the verification of invariants
>   - b) Is usually turned off in the final product
>   - c) Happens earlier than other forms of testing
> - Comment: c) is indirectly true in the sense that it is better to catch bugs early. However the primary reason is a).

**Approfondimento.** La risposta è sulla slide: **a)**. Gli invarianti sono esattamente le proprietà di sicurezza dello stato interno (slide 6), e i controlli in linea le verificano a ogni esecuzione. La b) è uno svantaggio, non un vantaggio (slide 7). La c) è l'argomento generale a favore del testing precoce: un bug trovato durante lo sviluppo costa molto meno di uno trovato in produzione, e i controlli in linea girano fin dalle primissime esecuzioni; ma lo stesso vale per il test di unità, quindi non è ciò che rende utile in modo specifico il test in linea.

### Slide 9 · Unit Testing

> - Local testing of functions, etc...
> - Good time to test against buffer overflows and other low-level coding mistakes

**Approfondimento.** Un **test di unità** mette alla prova una singola funzione o classe isolatamente. Chi testa ne conosce l'interfaccia e i limiti, quindi è il posto naturale per provare i **valori limite** dove si nascondono gli errori di basso livello: stringhe vuote, la lunghezza massima e una in più, dimensioni zero e negative, puntatori \`NULL\`, gli interi più grandi (la Lezione 3 per i buffer overflow).

- Per una funzione che copia in un buffer di 16 byte, i test con 15, 16 e 17 byte controllano i casi off-by-one; compilato con AddressSanitizer (Lezione 8, slide 14), il test fallisce esattamente al byte che trabocca invece di corrompere la memoria in silenzio.
- I test di unità sono anche il punto da cui parte il fuzzing moderno: un *fuzz target* di libFuzzer o AFL++ è un test di unità che riceve byte casuali invece di valori fissi, e il property-based testing (QuickCheck, Hypothesis, ed Echidna per gli smart contract) genera gli input di un test di unità a partire da una proprietà.
- Lezione 15, slide 41: il testing di sicurezza dovrebbe cominciare a livello di funzionalità o di unità, non solo alla fine.

## Test dell'interazione umana, di integrazione e di accettazione (pagine 10-12)

### Slide 10 · Human Interaction Testing

> - Does the UI lead users to make the correct security decisions?
> - Does the UI properly and effectively convey security information to the user?
> - Are error messages informative and pertinent?
>   - Click-through syndrome
> - Resilience to User Interface Abuse
>   - Phishing, social engineering
>   - Colored text so human-readable message is different from machine interpretation
>   - Obscured links, file names

**Approfondimento.** Gli utenti fanno parte del sistema, e un meccanismo che non sanno usare correttamente non protegge nulla. Lo studio classico è "Why Johnny Can't Encrypt" (Whitten e Tygar, 1999): con PGP 5.0, la maggior parte degli utenti del test non riuscì a cifrare correttamente un'email entro 90 minuti, e alcuni mandarono il segreto in chiaro credendolo protetto.

- **Decisioni e informazioni di sicurezza.** L'interfaccia deve rendere facile la scelta sicura e mostrare lo stato della sicurezza in un modo che gli utenti capiscano: le richieste di permessi della Lezione 23, slide 7, sono un esempio di decisioni del genere.
- **Click-through syndrome.** Gli avvisi che compaiono troppo spesso, o che gli utenti non capiscono, li abituano a cliccare "OK" o "Continue" senza leggere (assuefazione). In uno studio del 2013 su milioni di avvisi reali dei browser (Akhawe e Felt, "Alice in Warningland"), gli utenti andarono avanti comunque in circa un terzo degli avvisi sui certificati TLS di Firefox e in circa il 70% di quelli di Chrome. Anche i messaggi di errore devono essere *pertinenti*: devono dire all'utente che cosa fare, senza dare a un attaccante dettagli utili come gli stack trace, o "utente sconosciuto" distinto da "password errata", che rivela quali account esistono.
- **Abuso dell'interfaccia utente.** Attacchi che sfruttano la differenza fra ciò che vede l'essere umano e ciò che fa la macchina:
  - *Phishing e ingegneria sociale*: pagine che copiano l'aspetto di una banca, nomi di dominio somiglianti, compresi i nomi internazionalizzati in cui una "а" cirillica sembra una "a" latina.
  - *Testo colorato*: un testo del colore dello sfondo è invisibile per l'essere umano ma viene letto dal programma (parole nascoste per superare i filtri antispam, e oggi istruzioni nascoste nelle pagine web destinate agli assistenti di IA); al contrario, un messaggio può sembrare innocuo all'essere umano mentre il programma agisce su qualcos'altro.
  - *Link e nomi di file mascherati*: un link il cui testo mostra un indirizzo mentre punta a un altro; \`invoice.pdf.exe\` mostrato come \`invoice.pdf\` quando Windows nasconde le estensioni note; il carattere Unicode invisibile right-to-left override (U+202E), che inverte il testo che lo segue: \`photo\`, l'override e \`gnp.exe\` vengono visualizzati come \`photoexe.png\`.

### Slide 11 · Integration Testing

> - Interfaces, linking & loading
> - Test for discrepancies in assumptions and security models
>   - who was supposed to do authentication and access control?
> - Security testing
>   - Ensure that all operations that should be denied, are denied
>   - Verify that partial accesses can only access what they should

**Approfondimento.** Il **test di integrazione** mette insieme i componenti e ne verifica le interfacce. Molti difetti di sicurezza vivono proprio lì, perché ogni componente è stato scritto con delle ipotesi sugli altri.

- *Discrepanze nelle ipotesi*: il back end presume che il front end abbia validato l'input e autenticato l'utente, il front end presume che il back end ricontrolli, e alla fine non lo fa nessuno. Un attaccante chiama semplicemente il back end in modo diretto, scavalcando i controlli JavaScript della pagina web; lo stesso succede con i servizi interni che accettano qualunque richiesta provenga dalla rete interna.
- *Linking e caricamento*: il programma può caricare una libreria diversa da quella con cui è stato testato (il DLL search-order hijacking su Windows, \`LD_PRELOAD\` e \`LD_LIBRARY_PATH\` su Linux), o una versione diversa di una dipendenza.
- *Operazioni che dovrebbero essere negate*: casi di test negativi (Lezione 25, slide 7-9) per ogni operazione protetta, con ogni tipo di utente.
- *Accessi parziali*: un utente con diritti di sola lettura non deve poter scrivere; un utente che può vedere l'oggetto 17 non deve vedere l'oggetto 18 solo cambiando il numero nell'URL (insecure direct object reference). Il broken access control è al primo posto nella OWASP Top 10 del 2021.

### Slide 12 · Acceptance Testing

> - Customer validation step (ET - external test in beta)
> - Should include tests for likely threats
>   - Also, flaw-hypothesis testing
>     - Make hypotheses as to where flaws are likely and try to expose them
>   - Customer may not possess necessary skills!
>     - Customer trusts reviewer
>       - Reviewer responsibility to find flaws
>       - Is the reviewer hamstrung by an "obligation" to be nice to the vendor providing the software for review?
>     - Supposedly well-intentioned researchers or hackers might do so "for the public's sake"

**Approfondimento.** Nel **test di accettazione** il cliente verifica che il sistema consegnato faccia ciò che era stato concordato, spesso prima con un test esterno in una versione beta. Per la sicurezza dovrebbe includere test contro le minacce probabili per quel sistema.

- Il **flaw-hypothesis testing** è il metodo classico del penetration testing, sviluppato negli anni '70 alla System Development Corporation (Linde, 1975): studiare il sistema, fare ipotesi su dove è probabile che ci siano difetti (interfacce complesse, punti in cui il progetto non è chiaro, problemi passati), verificare ogni ipotesi, generalizzare i difetti trovati per cercarne di simili, e infine eliminarli.
- Di solito il cliente non ha le competenze, quindi il lavoro va a un **revisore** di cui il cliente si fida: una società di penetration testing o un laboratorio di certificazione (Common Criteria). La domanda della slide riguarda il conflitto di interessi: quando è il produttore a pagare la revisione, o a controllarne l'accesso, il revisore può essere tentato di ammorbidire i risultati, come i revisori contabili pagati dalle aziende che controllano.
- L'ultimo punto riguarda i ricercatori indipendenti (e gli hacker) che testano il software senza che nessuno glielo chieda, "for the public's sake". Le loro scoperte hanno valore, ma se e come pubblicarle è dibattuto: la disclosure coordinata (il produttore ha il tempo di correggere prima della pubblicazione), la full disclosure, e i programmi di bug bounty che pagano le segnalazioni. La Lezione 1, slide 23-24, mostra che le vulnerabilità hanno anche un prezzo di mercato.

## Test finale (pagine 13-15)

### Slide 13 · Final Testing

> - Test cases run against entire project
> - Fault injection
>   - Random input
>     - What happens if input is nonsense?
>       - Denial of service (crashes), etc...
>         - indicate possible compromises (buffer overflows)
>     - Bug isolation can be difficult
>       - Binary search:
>         - Bug is in X sequence of inputs, but not in first half nor second half
>         - Depends on internal state of project
>         - State of system unknown
>   - Grammar-generated input

**Approfondimento.** Il **test finale** esegue i casi di test sull'intero sistema. La **fault injection** crea di proposito condizioni anomale per vedere come reagisce il sistema: input non validi, ma anche system call che falliscono, un disco pieno, una connessione di rete interrotta.

- L'**input casuale** è il fuzzing (Lezione 6, slide 25-28; Lezione 25). Un crash su un input senza senso è come minimo un denial of service, e spesso il segno visibile di una corruzione della memoria: un buffer overflow che oggi fa solo andare in crash il programma può essere sfruttabile con un input costruito apposta.
- **Isolamento del bug.** Quando il programma va in crash dopo una lunga sequenza di input casuali, si vogliono i pochi input che contano. L'idea ovvia è la ricerca binaria: rieseguire la prima metà della sequenza, poi la seconda metà. Ma il bug può avere bisogno di input di entrambe le metà, uno per portare il programma in uno stato particolare e uno per scatenare il crash, e allora nessuna delle due metà fallisce da sola; e lo stato interno raggiunto dagli input non è visibile dall'esterno. Il *delta debugging* (Zeller e Hildebrandt, 2002) generalizza la ricerca binaria a questi casi e trova automaticamente un input minimo che fallisce; i fuzzer includono dei minimizzatori (afl-tmin, il \`-minimize_crash\` di libFuzzer), e gli strumenti di property-based testing *riducono* (shrink) i loro controesempi (Echidna riduce la sequenza di transazioni che fallisce).
- L'**input generato da una grammatica** segue una descrizione del formato dell'input, così gli input sono abbastanza ben formati da superare il parser e raggiungere il codice più profondo: i fuzzer basati sulla generazione della Lezione 25, slide 17-18.

### Slide 14 · Question (and Sample Answers)

> - Describe limitations of using random input for final (security) testing.
>   - Not all execution paths are tested
>   - Pseudo-random input is not completely random
>   - It may be difficult to identify and locate the bug, because random input long before a crash may have produced a special internal state of the software

**Approfondimento.** Le tre risposte di esempio, spiegate.

- **Non tutti i percorsi vengono testati.** Un input casuale soddisfa di rado condizioni strette: un ramo \`if (x == 12345)\` su un intero a 32 bit viene preso da un valore casuale su circa quattro miliardi, e gli input con checksum o un formato rigido vengono rifiutati dai primi controlli (Lezione 6, slide 28). Il testing casuale copre quindi bene i percorsi superficiali e male quelli profondi; la Lezione 25 mostra le risposte: il feedback della copertura (slide 28-29) e l'esecuzione simbolica (slide 20-26).
- **Pseudo-casuale non è casuale.** Gli input vengono da un generatore deterministico: la distribuzione dei valori può essere disuniforme o correlata, e lo stesso seme dà sempre gli stessi input, quindi esecuzioni diverse con lo stesso seme non esplorano nulla di nuovo (la stessa proprietà è utile per riprodurre un fallimento).
- **Difficile localizzare il bug.** Il crash può essere causato da uno stato costruito da input dati molto prima, quindi l'ultimo input non è il colpevole e bisogna rieseguire l'intera storia: è il problema dell'isolamento del bug della slide 13.

### Slide 15 · Question

> - In black box testing, the tester has no knowledge of the internal workings of the compiled, final artifact. Which kind of testing CAN'T you do in black box testing?
>   - a) Final testing
>   - b) Acceptance testing
>   - c) Inline testing

**Approfondimento.** La slide non dà la risposta; è la **c)**. Il test in linea (slide 6) significa scrivere asserzioni e controlli *dentro* il codice, quindi richiede il sorgente e la conoscenza dello stato interno: è white-box per definizione. Il test finale (slide 13) e il test di accettazione (slide 12) trattano il sistema finito nel suo insieme e ne guardano solo gli input e gli output, quindi si possono fare, e spesso si fanno, come test black-box: l'input casuale contro il programma compilato è esattamente ciò che fa il fuzzing black-box (Lezione 25, slide 13).
`;export{e as default};