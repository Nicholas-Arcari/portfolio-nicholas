var e=`La Lezione 25 è dedicata al **fuzzing** ("fuzzy testing" nel titolo): generare automaticamente grandi quantità di input di test e osservare i fallimenti, soprattutto i crash. Parte da ciò che serve a ogni test, una **test suite** e un **oracolo di test**, dalla **copertura del codice** come misura di una test suite (e dal suo effetto perverso sul codice difensivo), e dalle annotazioni usate come oracolo gratuito, che è il modo in cui funziona Echidna. Il testing di sicurezza deve anche cercare i comportamenti indesiderati, da cui i **casi di test negativi**, motivati dal bug "goto fail" di Apple. Poi il fuzzing vero e proprio: l'esperimento originale di Miller, i valori che vale la pena provare, i pro e i contro del fuzzing black-box e il fuzzing delle applicazioni web; e i **fuzzer più intelligenti**: **basati sulle mutazioni**, **basati sulla generazione** (motivati da vulnerabilità reali nei parser di formati di file), il **whitebox fuzzing** con l'esecuzione simbolica e i solver SMT (SAGE di Microsoft, con un esempio svolto) e il fuzzing **evolutivo**, guidato dalla copertura (afl). Continua la Lezione 6 (slide 22-31), che aveva introdotto il fuzzing fra gli strumenti, e la Lezione 24, dove l'input casuale era comparso come fault injection nel test finale. Le slide sono 30.

## Test suite, oracoli e copertura (pagine 1-5)

### Slide 1 · Frontespizio

> **Security in Software Applications**
>
> Fuzzy Testing

### Slide 2 · Test suites and Oracles

> To test a system we need
>
> - A test suite, i.e., a collection of data
> - A test oracle which determines whether the test is passed or an error is revealed.
>
> Defining test suites and oracles can be a lot of work
>
> - In the worst case, a test oracle is a long list of specification cases specifying -for each case- exactly what should happen
> - In the best case, a test oracle only checks if the application crashes
>
> NOTE: Crashes are good (for testing)

**Approfondimento.** Un test ha due metà: gli **input** (la test suite) e l'**oracolo**, il giudice che dice se l'output è giusto. La scelta degli input si può automatizzare; l'oracolo di solito è la parte difficile (il cosiddetto "oracle problem").

- *Caso peggiore*: una specifica completa del risultato atteso per ogni input, scritta e mantenuta a mano.
- *Caso migliore (il più economico)*: un **oracolo implicito** che non richiede alcuna conoscenza del programma: è andato in crash, si è bloccato o ha fatto scattare un sanitizer? Il fuzzing si basa su questo (Lezione 6, slide 25 e 27): poiché controllare l'esito non costa nulla, si possono provare milioni di input.
- In mezzo: le **asserzioni e annotazioni** che enunciano proprietà del programma (slide 5), e gli **oracoli differenziali**, che fanno passare lo stesso input per diverse implementazioni e segnalano ogni disaccordo (i Frankencerts della slide 9).
- *I crash fanno bene al testing*: un crash è un segno non ambiguo, e rilevabile automaticamente, che qualcosa non va, e avviene durante il testing invece che in produzione. Una corruzione silenziosa della memoria è molto peggio, perché nessuno la nota finché non viene sfruttata; per questo i sanitizer come AddressSanitizer trasformano gli errori silenziosi in crash (Lezione 8, slide 14).

### Slide 3 · Code coverage

> Code coverage criteria are used to measure how good a test suite is and they include
>
> - *Statement coverage*: Which (%) program statements have been executed by at least one test?
> - *Branch coverage*: Which (%) program branch options have been executed by at least one test?
>
> The fragment

\`\`\`c
void f (int x,y) { if (x>0) {y++};   y-- ; }
\`\`\`

> needs 1 test case for statement coverage and 2 for branch coverage

**Analisi del codice.**

- *Copertura delle istruzioni (statement coverage).* Un solo test con \`x > 0\`, per esempio \`x = 1\`, esegue ogni istruzione: il test, \`y++\` e \`y--\`.
- *Copertura dei rami (branch coverage).* L'\`if\` ha due esiti, vero e falso, e ciascuno deve essere preso da qualche test: \`x = 1\` e \`x = 0\`. Con il solo \`x = 1\` il caso in cui \`y++\` viene saltato non viene mai eseguito.
- *Esistono criteri più forti*: la condition coverage, la MC/DC (richiesta per il software avionico più critico) e la path coverage, che conta ogni combinazione di rami e cresce in modo esponenziale.
- *Che cosa la copertura non dice.* La copertura misura ciò che è stato **eseguito**, non ciò che è stato **controllato**: una test suite con copertura del 100% e nessun oracolo non trova nulla. Una copertura bassa è un chiaro campanello d'allarme (il codice morto del bug goto fail, slide 9, non era mai stato eseguito); una copertura alta è necessaria ma non sufficiente.
- *Sviste.* \`int x,y\` non è una lista di parametri valida in C o in Java (ogni parametro ha bisogno del suo tipo: \`int x, int y\`), e il \`;\` dopo \`{y++}\` è un'istruzione vuota, innocua.

### Slide 4 · Perverse effect of coverage criteria

> - High coverage criteria may discourage defensive programming

\`\`\`java
void m(File f){
  if <security_check_fails> {
           log (...);
           throw (SecurityException);}
try{ <the main part of the method> }
catch (SomeException) {
         log(...);
         <some corrective action>;
         throw (SecurityException); }
}
\`\`\`

> If the green defensive code is difficult to trigger in tests, it may be tempting (or required) to remove this code to improve test coverage …

**Analisi del codice.** Sulla slide il controllo di sicurezza con il suo logging e la sua eccezione, e l'intero blocco \`catch\`, sono in verde: sono il "green defensive code". L'intestazione del metodo, il \`try\` con la parte principale e la graffa di chiusura sono in nero.

- *Che cosa fa.* Uno schizzo in stile Java: il metodo prima controlla una condizione di sicurezza e si rifiuta di continuare se fallisce; poi esegue la sua parte principale, e se questa solleva un'eccezione la registra nel log, esegue un'azione correttiva e la trasforma in una \`SecurityException\`.
- *Il problema.* Il codice difensivo gestisce situazioni che non dovrebbero mai accadere in un'esecuzione normale, quindi i test ordinari non lo raggiungono, e risulta come righe non coperte. Se il progetto (o uno standard) richiede, per esempio, il 90% di branch coverage, il modo più facile di raggiungere l'obiettivo è cancellare proprio il codice che protegge il programma. La copertura è diventata un obiettivo invece che una misura (la legge di Goodhart: "quando una misura diventa un obiettivo, cessa di essere una buona misura").
- *Correzione.* Non togliere il codice: testarlo. I casi di test negativi (slide 7) e la fault injection (Lezione 24, slide 13) fanno fallire il controllo di sicurezza e fanno lanciare \`SomeException\` alla parte principale, per esempio con un mock object; dove questo è davvero impossibile, escludere esplicitamente le righe dalla metrica, con una giustificazione.

### Slide 5 · Annotation as Oracle

> Annotations in the code, e.g.
>
> - of C/C++ code in SAL for PREfast
> - of Java code in JML for ESC/2 or OpenJML
>
> can be used as test oracle by performing runtime assertion checking
>
> - Annotations provide a test oracle for free !!
>
>   *You can test by inputting random data and see if the annotations are violated*
>
> Echidna - The Ethereum Smart Contract Fuzzer works in this way!
>
> https://github.com/crytic/echidna
>
> - Runtime checking of information flow properties (e.g., SPARTA policies for Android) requires “heavy” instrumentation of the code in order to trace the origin of data *within* the running application, so called dynamic taint tracking

**Approfondimento.** Le annotazioni dicono che cosa il codice dovrebbe fare, ed erano state scritte per i checker statici; il punto della slide è che si possono controllare anche **a tempo di esecuzione**, e allora sono un oracolo che non costa nulla in più.

- **SAL** (il Source-code Annotation Language di Microsoft) descrive buffer e puntatori nelle firme C/C++, per esempio che un parametro punta a un buffer di \`n\` elementi; **PREfast** (l'opzione \`/analyze\` del compilatore Microsoft) le controlla staticamente (Lezione 3, slide 50; Lezione 5, slide 28).
- **JML** (il Java Modeling Language, Lezione 21, slide 21) scrive precondizioni, postcondizioni e invarianti come commenti speciali (\`//@ requires\`, \`//@ ensures\`, \`//@ invariant\`). ESC/Java2 (che la slide chiama "ESC/2") e OpenJML li controllano staticamente; OpenJML può anche compilarli in controlli a tempo di esecuzione.
- Il **runtime assertion checking** trasforma ogni annotazione in un controllo eseguito durante l'esecuzione. Dare allora in pasto al programma dati casuali significa testarlo rispetto alla sua stessa specifica: ogni input che viola un'annotazione è una segnalazione di bug, senza output attesi scritti a mano. È l'idea del property-based testing (QuickCheck, Hypothesis), e del test in linea della Lezione 24, slide 6, reso automatico.
- **Echidna** (di Trail of Bits, la cui organizzazione GitHub è \`crytic\`) fa esattamente questo per gli smart contract Solidity: le proprietà sono funzioni il cui nome comincia con \`echidna_\` e che devono sempre restituire \`true\`, oppure istruzioni \`assert\` nel contratto; Echidna genera sequenze casuali di transazioni, guidato dalla copertura, e quando una proprietà fallisce riporta la sequenza, ridotta a una minima. Per il lato Ethereum si veda la Lezione 16, slide 28.
- Il **flusso dell'informazione** (Lezione 20) è più difficile: una proprietà come "i dati della rubrica non raggiungono mai la rete" non è un controllo su un valore in un punto, quindi verificarla a tempo di esecuzione richiede il **dynamic taint tracking**: ogni valore porta un'etichetta che registra da dove viene, e le etichette vengono propagate da ogni operazione, che è la strumentazione "heavy" della slide (TaintDroid lo faceva per le app Android nel 2010). SPARTA, dell'Università di Washington, esprime politiche di flusso di questo tipo per le app Android e le controlla staticamente con un sistema di tipi, l'approccio della Lezione 20.

## Testing di sicurezza e casi di test negativi (pagine 6-9)

### Slide 6 · Security testing is difficult

> Normal testing looks at correct - wanted behavior for sensible inputs and some inputs on borderline conditions
>
> Security testing also needs to look for wrong - unwanted behavior for really strange input
>
> Normal use of the system is more likely to reveal functional problems than security problems
>
> - users complain about functional problems
> - hackers never complain about security problems

**Approfondimento.** Due differenze fra il testing normale e quello di sicurezza.

- **Che cosa cercare.** Il testing normale controlla il comportamento *voluto*, che è elencato nei requisiti, su input *sensati* più qualche caso limite. Il testing di sicurezza deve cercare anche il comportamento *non voluto*, che nessuno elenca perché è tutto ciò che il sistema non dovrebbe fare (Lezione 1, slide 32), e su input *davvero strani* che nessun utente normale produrrebbe. La nota figura di Herbert Thompson mostra due cerchi sovrapposti, il comportamento previsto e quello realmente implementato: i bug ordinari sono comportamento previsto che manca, mentre molti difetti di sicurezza sono comportamento implementato senza essere previsto, effetti collaterali che nessuno ha chiesto.
- **Chi trova i bug.** I bug funzionali emergono da soli: gli utenti ci sbattono contro e si lamentano. I bug di sicurezza vengono attivati solo da chi li cerca, e gli attaccanti hanno ogni ragione di tacere: li sfruttano, o li vendono (Lezione 1, slide 23-24). Quindi l'assenza di lamentele sulla sicurezza non dice nulla, e il testing di sicurezza deve andare a cercare di proposito: test negativi (prossima slide), fuzzing, penetration testing.

### Slide 7 · Negative test cases

> Thinking about abuse cases is a useful way to come up with security tests
>
> - What would an attacker try to do?
> - Where could the implementation slip up?
>
> This gives rise to negative test cases: Tests which are *supposed* to fail

**Approfondimento.** Un **caso di test negativo** verifica che qualcosa di vietato venga rifiutato: il test passa quando l'operazione fallisce, nel modo giusto.

- Esempi: un login con una password sbagliata deve essere respinto; l'utente A non deve poter leggere i dati dell'utente B; un client TLS deve rifiutare un certificato scaduto, revocato o autofirmato, o un certificato per un altro host; un messaggio malformato deve produrre un errore, non essere accettato. La Lezione 6, slide 23, elenca gli stessi test di ciò che "non deve succedere".
- Gli abuse case (Lezione 15, slide 42-44; Lezione 24, slide 3) danno l'elenco: per ogni cosa che un attaccante tenterebbe, un test che verifica che venga fermata. La seconda domanda, "where could the implementation slip up?", rimanda al codice stesso: ogni controllo nel codice merita un test che lo faccia fallire.
- Senza test negativi, un controllo che non fa assolutamente nulla supera ogni test positivo, ed è esattamente ciò che è successo con il bug della prossima slide.

### Slide 8 · iOS goto fail SSL bug

> SSLVerifySignedServerKeyExchange function contained:

\`\`\`c
…
if ((err = SSLHashSHA1.update(&hashCtx, &clientRandom)) != 0)
       goto fail;
if ((err = SSLHashSHA1.update(&hashCtx, &serverRandom)) != 0)
       goto fail;
if ((err = SSLHashSHA1.update(&hashCtx, &signedParams)) != 0)
       goto fail;
       goto fail;
if ((err = SSLHashSHA1.final(&hashCtx, &hashOut)) != 0)
       goto fail;
err = sslRawVerify(...);
… other checks …
fail:
    … buffer frees (cleanups) …
    return err
\`\`\`

**Analisi del codice.** Sulla slide, \`… other checks …\` e \`… buffer frees (cleanups) …\` sono in corsivo: stanno per codice che non viene mostrato.

- *Che cosa fa.* È l'implementazione TLS di Apple (SecureTransport), usata da iOS e OS X. In un handshake TLS con uno scambio di chiavi Diffie-Hellman effimero, il server firma i suoi parametri di scambio delle chiavi, e il client deve verificare quella firma: calcola l'hash del client random, del server random e dei parametri firmati, poi controlla la firma del server sull'hash con \`sslRawVerify\`. Ogni passo salva un codice d'errore in \`err\`; in caso di errore, \`goto fail\` salta alla pulizia, che restituisce \`err\` (0 significa successo).
- *La vulnerabilità.* Il secondo \`goto fail;\` dopo il terzo \`if\` non è controllato da nessun \`if\`: senza graffe, solo il primo \`goto fail;\` appartiene all'\`if\`, e l'indentazione lo nasconde. Il secondo viene sempre eseguito. A quel punto \`err\` vale 0, perché l'ultimo aggiornamento dell'hash è riuscito, quindi la funzione salta a \`fail\` e restituisce successo **senza mai chiamare \`sslRawVerify\`**: la firma non viene mai controllata.
- *Exploit.* Un man in the middle (per esempio su una rete Wi-Fi pubblica) invia il certificato del server vero, che è valido, ma firma lo scambio delle chiavi con una chiave propria. Il client accetta, e l'attaccante può leggere e modificare la connessione "sicura", per ogni app che usava il TLS di sistema. Il bug è CVE-2014-1266, corretto nel febbraio 2014 (iOS 7.0.6 e OS X 10.9.2).
- *Perché i test non l'hanno visto.* Ogni test positivo passa: un server corretto con una firma corretta viene accettato, come deve essere. Solo un test negativo, uno scambio di chiavi del server con una firma **sbagliata** che deve essere rifiutato, rivela il bug (slide 9).
- *Correzione.* Cancellare la riga duplicata. Difese contro questa classe di errori: le graffe intorno al corpo di ogni \`if\` (una regola dello standard di programmazione CERT C), gli avvisi del compilatore per il codice irraggiungibile (\`-Wunreachable-code\` di Clang) e per l'indentazione fuorviante (\`-Wmisleading-indentation\` di GCC, parte di \`-Wall\` da GCC 6, che segnala esattamente questo schema), la misura della copertura (la riga con \`sslRawVerify\` non era mai stata eseguita) e la code review.

### Slide 9 · Negative test cases

> - David Wheeler's 'The Apple gotofail vulnerability: lessons learned' gives a good discussion of this bug and of ways to prevent it, incl. the need for negative test cases
>
>   http://www.dwheeler.com/essays/apple-goto-fail.html
>
> The FrankenCert test suite provides (broken) certificate chains to test for flaws in the program logic for handling certificate flaws.
>
> *[Brubaker et al, Using Frankencerts for Automated Adversarial Testing of Certificate Validation in SSL/TLS Implementations, Oakland 2014]*
>
> - Note that compiler warnings about dead code (aka unreachable code) could (should?) also have spotted this bug.
> - Code coverage requirements on the test suite would also have helped.

**Approfondimento.** Come si sarebbe potuto scoprire il bug goto fail.

- Il **saggio di Wheeler** (David A. Wheeler, l'autore del mazzo della Lezione 6 e di Flawfinder) passa in rassegna le contromisure una per una: test negativi, misura della copertura, avvisi del compilatore, analisi statica, stile di programmazione con le graffe, revisione. Nessuna basta da sola; ognuna di esse avrebbe probabilmente scoperto questo bug.
- **Frankencerts** (Brubaker e altri, IEEE Symposium on Security and Privacy, detto "Oakland" dalla sua sede originale, 2014): milioni di certificati costruiti ricombinando a caso parti (estensioni, vincoli, date, nomi) di certificati reali, così da essere sintatticamente validi ma semanticamente strani. Ciascuno viene dato a molte implementazioni TLS, e l'oracolo è **differenziale**: quando le implementazioni non sono d'accordo sull'accettare un certificato, almeno una di esse sbaglia. Il metodo ha trovato gravi bug di validazione in diverse librerie. È fuzzing, con casi di test negativi generati automaticamente.
- **Codice morto**: tutto il codice dopo il \`goto fail;\` duplicato fino all'etichetta è irraggiungibile, cosa che un compilatore può rilevare; l'avviso esisteva ma non era attivo per impostazione predefinita.
- **Copertura**: un rapporto di copertura avrebbe mostrato che \`sslRawVerify\` e i controlli successivi non erano mai stati eseguiti da nessun test, un campanello d'allarme per il codice che fa il controllo più importante della funzione.

## Fuzzing (pagine 10-14)

### Slide 10 · Fuzz testing

> Fuzzing a.k.a fuzz testing proposed by B.Miller at Wisconsin in 1988
>
> - People assumed that utility programs could correctly process any input values and these programs were available to all
> - Found that they could crash 25-33 % of UNIX utility programs
> - Run lots of programs with random input, identify the crashes and correlate the input that caused the crashes.
> - *Major problems*: not checking returns, array indices, …

**Approfondimento.** La storia del progetto proposto da Barton Miller ai suoi studenti nel 1988 all'Università del Wisconsin è raccontata nella Lezione 6, slide 26. I risultati furono pubblicati nel 1990 ("An Empirical Study of the Reliability of UNIX Utilities"): flussi casuali di caratteri mandavano in crash o bloccavano fra un quarto e un terzo delle utility standard di ogni versione di UNIX provata. Lo studio è stato ripetuto più volte da allora (sulle applicazioni X Window, su Windows, su macOS, e di nuovo su Linux nel 2020), e ogni volta ha trovato ancora dei crash.

- *"Available to all"*: le utility sono eseguite da tutti, su dati che spesso vengono da altrove (file, rete, altri programmi), e alcune girano con privilegi (i programmi setuid, Lezione 11). Un crash su input casuale è un problema di robustezza, e lo stesso difetto con un input costruito ad arte è spesso un problema di sicurezza.
- *Le cause*: valori di ritorno non controllati (un \`malloc\` o un \`read\` falliti usati come se fossero riusciti), indici di array fuori dai limiti (buffer overflow, Lezione 3), e anche funzioni pericolose come \`gets\`, puntatori nulli e caratteri con segno usati come indici. Sono gli errori classici del C delle prime lezioni, trovati dal tester più stupido possibile.

### Slide 11 · Fuzzing

> it is a very effective security testing technique, largely automated
>
> Basic idea: generate (semi-)automatically random input to see if the application crashes
>
> The original form of fuzzing generated very long input to see if the system crashes with segmentation fault
>
> - What kind of bug would this signal?
>   - Buffer overflow problem
> - Why a very long input?
>   - To make it likely that buffer overruns cross segmentation boundaries

**Approfondimento.** Un **segmentation fault** è il segnale che il sistema operativo manda a un processo che tocca memoria che non può usare: un indirizzo non mappato, o una pagina senza il permesso necessario. Un piccolo buffer overflow di solito non lo provoca: sovrascrive in silenzio le variabili vicine, i registri salvati o i metadati dello heap, dentro memoria che appartiene al processo, e il programma va avanti con dati corrotti (Lezione 3). Un input **molto lungo** trabocca abbastanza da uscire dalla fine della regione mappata, o da sovrascrivere un indirizzo di ritorno o un puntatore con spazzatura che poi viene usata, e il crash rende visibile l'overflow. Oggi il compilatore può fare di meglio: con AddressSanitizer un overflow di un solo byte ferma subito il programma (Lezione 8, slide 14), quindi bastano input corti per rivelarlo.

### Slide 12 · Simple fuzzing

> What input would you use for fuzzing ?
>
> - Very long strings
> - Empty string
> - Max or min values of integers
> - Zero or negative integer values
> - Depending on what you are fuzzing, consider special values, characters or keywords likely to trigger bugs
>   - Null values, newline, end-of-file characters
>   - Format string characters
>   - Semicolons, slashes, backslashes, quotes
>   - Application specific keywords such as halt, DROP TABLES…

**Approfondimento.** Ogni valore mira a una classe di bug vista nel corso.

| Input | Bug tipico che provoca |
| --- | --- |
| stringhe molto lunghe | buffer overflow (Lezione 3) |
| stringa vuota | errori off-by-one, controlli mancanti per la lunghezza 0, codice che presume almeno un carattere |
| interi massimi e minimi | integer overflow nei calcoli delle dimensioni (\`n + 1\`, \`n * sizeof(x)\`), negazione del valore minimo |
| zero e valori negativi | divisione per zero, dimensioni negative convertite in enormi numeri senza segno |
| byte NUL | stringhe C troncate: un controllo vede \`file.php\` mentre il nome completo è \`file.php\\0.jpg\` |
| a capo, fine file | righe contraffatte nei file di log e negli header HTTP; parser che si fermano prima del tempo |
| caratteri delle format string (\`%s\`, \`%x\`, \`%n\`) | vulnerabilità di format string (Lezione 4) |
| punti e virgola, slash, backslash, virgolette | command injection, path traversal con \`../\`, SQL injection e cross-site scripting (Lezioni 5 e 9) |
| parole chiave dell'applicazione | comandi come \`halt\` o \`DROP TABLE\` (l'istruzione SQL; sulla slide "TABLES") che rivelano un'injection quando vengono eseguiti |

Elenchi come questo sono i **dizionari** che i fuzzer reali prendono in input (l'opzione \`-x\` di afl), e gli "interesting values" che afl prova da solo (slide 29).

### Slide 13 · Pro and Cons of (black box) fuzzing

> Pros
>
> - Little effort
>   - Test cases generated automatically as oracle simply looks for crashes
>   - Simple fuzzing of C/C++ code binary gives a good idea of robustness of code
>
> Cons
>
> - Will not find all the bugs
> - Crashes not easy to analyze, but it is a clear true positive that something is wrong
> - For programs with complex input, more work needed for good code coverage
>
> Hence lots of work on ‘smarter’ fuzzers

**Approfondimento.** Il fuzzing *black-box* non sa nulla del codice: manda solo input e osserva.

- **Pro.** È economico da allestire, non richiede né il codice sorgente né una specifica, e ogni crash che trova è un **vero positivo** nel vocabolario della Lezione 6, slide 4: a differenza di un analizzatore statico, non segnala mai un problema che non c'è.
- **Contro.**
  - Non dà alcuna garanzia: ciò che non raggiunge, non lo testa (Lezione 24, slide 14).
  - Un crash mostra *che* qualcosa non va, non *che cosa*. Migliaia di input che provocano crash vanno **smistati** (triage): raggruppati per il punto in cui vanno in crash (lo stack trace) per trovare i bug distinti, minimizzati (Lezione 24, slide 13) e valutati quanto a sfruttabilità.
  - Gli input con una struttura (checksum, dati compressi, campi lunghezza, protocolli con diversi passi) vengono per lo più rifiutati dai primi controlli, quindi il codice profondo non viene mai raggiunto (Lezione 6, slide 28).

Il resto della lezione riguarda i fuzzer "più intelligenti" che affrontano l'ultimo punto.

### Slide 14 · Fuzzing web apps

> Could a fuzzer detect SQL injections or XSS vulnerabilities?
>
> - For SQL injections monitor database for error messages
> - For XSS see if the website echoes HTML tags in user input
>
> - There are various tools to fuzz web applications: Spike proxy, HP Webinspect, AppScan, WebScarab, Wapiti, …
> - Some fuzzers crawl a website gathering traffic themselves, other fuzzers modify traffic generated by other means
>
> Can we expect false positives/negatives ?
>
> - False negatives due to test cases not hitting the vulnerability
> - False positives and negatives due to incorrect test oracles
>   - For SQL injection not recognizing some sql database errors (false neg)
>   - For XSS signaling quoted echoed responses as XSS (false pos)

**Approfondimento.** Per le applicazioni web un crash non è il fallimento interessante, quindi l'oracolo deve riconoscere la vulnerabilità dalla risposta.

- **SQL injection**: iniettare apici e frammenti SQL (Lezione 9) e cercare nella pagina messaggi di errore del database, come "You have an error in your SQL syntax" di MySQL. La SQL injection *blind* non mostra alcun errore (Lezione 10, slide 42-43), e un oracolo che cerca solo messaggi noti non la vede, così come non vede i messaggi dei database che non conosce: falsi negativi.
- **Cross-site scripting**: iniettare un tag o uno script innocuo e controllare se torna nella pagina **senza escaping**. Se torna codificato (\`&lt;script&gt;\`) o come valore fra virgolette in un contesto in cui non può essere eseguito, l'input è stato ripetuto ma non c'è alcuna vulnerabilità: un oracolo ingenuo segnala un falso positivo.
- **Strumenti**: l'elenco della slide è degli anni 2000 (SPIKE Proxy, HP WebInspect, IBM AppScan, OWASP WebScarab, Wapiti); oggi i più comuni sono OWASP ZAP e Burp Suite. Sono gli scanner di applicazioni web della Lezione 6, slide 24. Alcuni esplorano il sito da soli per trovare moduli e parametri; altri fanno da proxy, intercettando il traffico prodotto da una persona o da una test suite funzionale e ripetendolo con delle modifiche, il che raggiunge pagine che un crawler non troverebbe (per esempio dietro un login).

## Fuzzing più intelligente (pagine 15-19)

### Slide 15 · Smarter fuzzing

> - Mutation-based fuzzers
>   - Apply random mutations to existing valid input
>     - E.g., observe network traffic then replay with some modifications
>   - More interesting valid input than just random input
> - Generation-based a.k.a. grammar-based fuzzers
>   - Generate semi-well-formed input from scratch based on some knowledge of file format or network protocol
>     - More work to construct the fuzzer
> - Evolutionary fuzzers
>   - Observe how input is processed to learn which mutations are interesting
> - Whitebox approaches
>   - Analyze the code to determine interesting inputs

**Approfondimento.** Le quattro famiglie, dalla minore alla maggiore conoscenza del programma, ciascuna con le sue slide:

- **Basato sulle mutazioni** (slide 16): partire da esempi validi e modificarli a caso. Nessuna conoscenza del formato; la portano gli esempi.
- **Basato sulla generazione** (slide 17-18): costruire gli input da una descrizione del formato, una grammatica o una specifica. Conoscenza del formato, scritta a mano.
- **Evolutivo** (slide 28-29): mutazioni guidate dal feedback del programma in esecuzione, in pratica la copertura del codice. Un po' di conoscenza del codice, ottenuta automaticamente con la strumentazione ("grey box").
- **Whitebox** (slide 20-27): analizzare il codice, con l'esecuzione simbolica, per calcolare gli input che prendono percorsi nuovi. Conoscenza completa del codice.

L'input *semi-well-formed* della seconda famiglia è l'idea chiave di tutto il fuzzing intelligente: un input abbastanza corretto da superare i primi controlli del parser, e abbastanza sbagliato da mettere alla prova la gestione degli errori e i casi limite che stanno dietro.

### Slide 16 · Mutation-based fuzzing

> - Supply well-formed input
>   - Generate random changes to that input
> - No assumption about input
>   - Only assumes that variants of well-formed input may cause problems
> - Easy to setup and not dependent on program details
> - May be strongly biased by the initial input
> - Still prone to problems:
>   - May rerun the same path over again
>   - May be hard to generate inputs for certain paths
>
> *Example*: zzuf http://sam.zoy.org/zzuf/

**Approfondimento.** Un fuzzer **basato sulle mutazioni** prende un insieme di input di esempio validi (i *seed* o il *corpus*) e ne produce delle varianti: invertendo bit, sostituendo, inserendo o cancellando byte, ripetendo pezzi.

- *Perché funziona*: un file valido mutato è per lo più valido, quindi supera i primi controlli del parser, a differenza di byte puramente casuali. Quanto possa costare poco lo mostrò Charlie Miller nel 2010 ("Babysitting an army of monkeys"): un fuzzer a mutazioni di cinque righe di Python, eseguito con un grande insieme di file di esempio su quattro programmi (Adobe Reader e Anteprima di Apple per il PDF, Microsoft PowerPoint e OpenOffice Impress per le presentazioni), produsse un lungo elenco di crash.
- *Distorsione* (bias): il fuzzer esplora i dintorni dei suoi seed. Partendo da file JPEG, difficilmente metterà alla prova il decoder PNG di una libreria di immagini; la scelta dei seed decide che cosa viene testato.
- *Cecità*: senza feedback, non può sapere se una variante ha raggiunto codice nuovo o ha percorso lo stesso cammino di mille altre, e i percorsi protetti da una condizione stretta (un valore magico, un checksum) restano fuori portata. I fuzzer evolutivi delle slide 28-29 aggiungono proprio questo feedback.
- *zzuf* (di Sam Hocevar) è un fuzzer a mutazioni "trasparente": intercetta le letture di file e di dati di rete del programma e inverte bit a caso in ciò che il programma riceve, quindi il programma non ha bisogno di alcuna modifica.

### Slide 17-18 · Generation-based fuzzing

> (17)
>
> - For a given file format or a communication protocol, a generational fuzzer tries to generate files or data packets slightly malformed or hit corner cases in the spec
> - Possible start:
>   - grammar defining legal input or
>   - data format specifications
> - Typical things to fuzz
>   - Many/all possible values for a specific field
>     - Esp undefined values or values Reserved for Future Use (RFU)
>   - Incorrect lengths, lengths that are zero, payloads too short/long
>
> Tools to build such fuzzers SNOOZE, SPIKE, Peach Fuzz, …
>
> (18)
>
> - Can be more accurate but at a cost
>
> Pros: More complete search
>
> - Values more specific to the program operations
> - Can account for dependencies between inputs
>
> Cons: more work
>
> - Retrieve the specification (is there one?)
> - Write the generator - ad hoc
>
> Need to do it for each program and each format

**Approfondimento.** Un fuzzer **basato sulla generazione** conosce il formato: da una grammatica o da una specifica costruisce ogni messaggio campo per campo, mantenendo corretta la struttura e scegliendo i valori in modo da mettere sotto sforzo il programma.

- *Che cosa sottoporre a fuzzing.* Ogni valore possibile di un campo, soprattutto quelli che la specifica lascia indefiniti o *riservati per usi futuri*: il codice per i valori che "non possono capitare" è testato di rado. E soprattutto le **lunghezze**: un campo lunghezza che non concorda con i dati che seguono. Heartbleed (2014) era esattamente un payload troppo corto per il suo campo lunghezza: il codice heartbeat di OpenSSL si fidava della lunghezza dichiarata nel messaggio e rimandava indietro altrettanti byte della propria memoria.
- *Dipendenze fra gli input.* Checksum, lunghezze, offset e l'ordine dei messaggi di un protocollo dipendono da altre parti dell'input. Un generatore li calcola correttamente (o li rompe di proposito, uno alla volta), quindi i suoi input superano i controlli che fermano le mutazioni casuali (Lezione 6, slide 28).
- *Costo.* Qualcuno deve trovare la specifica (i formati proprietari spesso non ne hanno), scrivere il modello del formato e tenerlo aggiornato, per ogni programma e ogni formato.
- *Strumenti.* SPIKE (2002, a blocchi: un messaggio è descritto come blocchi annidati le cui lunghezze vengono calcolate automaticamente), Peach (formati descritti in modelli XML), SNOOZE (protocolli di rete con stato, 2006), e altri più recenti come boofuzz. La generazione basata su grammatiche si usa anche per i linguaggi di programmazione: Csmith genera programmi C casuali per testare i compilatori, e i browser vengono sottoposti a fuzzing con JavaScript e HTML generati.

### Slide 19 · CVEs suggest fuzzing file formats

> Microsoft Security Bulletin MS04-028
>
> Buffer Overrun in JPEG Processing (GDI+) Could Allow Code Execution
>
> Impact of Vulnerability: Remote Code Execution
>
> Maximum Severity Rating: Critical
>
> Recommendation: Customers should apply the update immediately
>
> - Root cause: a zero sized comment field, without content.
>
> CVE-2007-0243
>
> Sun Java JRE GIF Image Processing Buffer Overflow Vulnerability
>
> Critical: Highly critical Impact: System access Where: From remote
>
> *Description*: A vulnerability has been reported in Sun Java Runtime Environment (JRE), which can be exploited by malicious people to compromise a vulnerable system. The vulnerability is caused due to an error when processing GIF images and can be exploited to cause a heap-based buffer overflow via a specially crafted GIF image with an image width of 0. Successful exploitation allows execution of arbitrary code.
>
> Note *buffer overflow in* (native library of) *a memory-safe language*

**Approfondimento.** Due vulnerabilità reali causate proprio dalle "lengths that are zero" della slide 17. Sulla slide i titoli dei bollettini sono in blu, le cause in rosso, e le etichette "Impact of Vulnerability", "Maximum Severity Rating", "Recommendation", "Critical", "Impact" e "Where" sono sottolineate.

- **MS04-028** (settembre 2004): GDI+, la libreria grafica di Windows, faceva traboccare un buffer quando decodificava un file JPEG. Un segmento di commento JPEG comincia con una lunghezza di 2 byte che *include* i due byte della lunghezza stessa, quindi la lunghezza del contenuto è la lunghezza meno 2. Con una lunghezza dichiarata di 0 o 1 la sottrazione va sotto zero, e come numero senza segno diventa enorme: il decoder copiava molti più dati di quanti il buffer potesse contenerne. Qualunque programma che mostrasse immagini attraverso GDI+ (browser web, client di posta, Office) poteva essere attaccato con un'immagine. Exploit dimostrativi furono pubblicati entro circa una settimana dal bollettino, e file JPEG malevoli comparvero presto nei newsgroup.
- **CVE-2007-0243** (gennaio 2007): il runtime Java faceva traboccare un buffer sullo heap quando decodificava un'immagine GIF di larghezza 0, quindi una pagina web con un'applet poteva eseguire codice sulla macchina del visitatore.
- **La nota**: Java ha la memory safety, ma i suoi decoder di immagini erano scritti in C e chiamati attraverso codice nativo. Le garanzie della Lezione 19 valgono solo per il codice Java; le librerie native fanno parte della trusted computing base, e sono scritte in un linguaggio unsafe (Lezione 19, slide 25-26).
- *La lezione*: i parser di formati binari complessi (immagini, font, documenti, video) ricevono dati non fidati da ogni parte e sono pieni di campi di lunghezza e dimensione, quindi sono il bersaglio principale del fuzzing. Lo sono ancora: nel 2023 un heap overflow in libwebp, il decoder di immagini WebP usato da tutti i principali browser (CVE-2023-4863), è stato sfruttato in attacchi reali.

## Whitebox fuzzing con l'esecuzione simbolica (pagine 20-27)

### Slide 20 · Whitebox fuzzing using symbolic execution

> - Basic problem with fuzzing: how can we generate inputs that trigger interesting code executions?
> - Fuzzing the following code is unlikely to hit the error case

\`\`\`c
int foo(int x) {
    y = x+3;
    if (y==13) abort(); // error
}
\`\`\`

> The idea behind whitebox fuzzing: if we know the code, then by analysing the code we can find interesting values to try
>
> SAGE (Scalable Automated Guided Execution) is a tool from Microsoft Research that uses symbolic execution of x86 binaries to generate test cases

**Analisi del codice.**

- *Input casuale.* L'errore si raggiunge solo quando \`x + 3 == 13\`, cioè per \`x = 10\`. Un intero casuale a 32 bit vale 10 con probabilità 1 su 2³² (circa una su quattro miliardi): un fuzzer black-box non ci arriverà praticamente mai.
- *Whitebox.* Leggendo il codice, la condizione sul percorso verso \`abort()\` è \`x + 3 == 13\`; un risolutore di vincoli risponde subito \`x = 10\`. È tutta l'idea delle slide seguenti: trasformare le condizioni lungo un percorso in equazioni, e risolverle.
- (\`y\` non è dichiarata, e \`foo\` non restituisce alcun valore: il codice è uno schizzo.)

### Slide 21-22 · Whitebox fuzzing using symbolic execution / Symbolic execution

\`\`\`c
m(int x,y){
      x = x + y;
      y = y - x;
      if (2*y > 8)
      { ...
      }
      else
      if (3*x < 10){ ...
                   }
}
\`\`\`

> (21) Which values should we provide for x and y to trigger execution of the two if-branches?
>
> (22)
>
> If x=N and y=M
>
> x becomes N+M
>
> y becomes M-(N+M) = -N
>
> if-branch taken if -2N > 8, i.e., N < -4
>
> Second if-branch taken if N>= -4 and 3(M+N) < 10
>
> SMT solvers are tools that can simplify such constraints and produce test data that satisfy them, or prove that they are not satisfiable
>
> This generates test data automatically and with good coverage

**Analisi del codice.** La slide 21 pone la domanda accanto al codice; la slide 22 mostra lo stesso codice con l'esecuzione simbolica scritta a destra, ogni riga accanto all'istruzione che descrive.

- *Esecuzione simbolica.* Gli input ricevono valori simbolici, \`x = N\` e \`y = M\`. Il primo assegnamento rende \`x = N + M\`; il secondo rende \`y = M - (N + M) = -N\`. Il primo test, \`2*y > 8\`, diventa \`-2N > 8\`, cioè \`N < -4\`; il secondo test si raggiunge solo quando il primo fallisce, quindi la sua *path condition* è \`N ≥ -4\` e \`3(N + M) < 10\`.
- *Dati di test.* Un input per percorso, da un solver: \`x = -5, y = 0\` prende il primo ramo (poi \`x = -5\`, \`y = 5\`, e \`2*5 = 10 > 8\`); \`x = 0, y = 0\` prende il secondo (\`3*0 < 10\`); \`x = 0, y = 10\` non ne prende nessuno (\`3*10 = 30\`). Tre test, piena branch coverage.
- I *solver SMT* (Satisfiability Modulo Theories: logica più aritmetica, array, bit-vector), come Z3 di Microsoft Research, risolvono queste path condition o dimostrano che sono insoddisfacibili, il che significa che il percorso è codice morto.
- *Interi macchina.* La slide calcola con gli interi matematici. Con l'aritmetica a 32 bit, i valori estremi ricominciano da capo: per \`N = -2³¹\`, \`-N\` è di nuovo \`-2³¹\` e \`2*y\` vale 0, quindi il primo ramo non viene preso benché \`N < -4\` (in Java; in C, l'overflow con segno è comportamento indefinito). I solver possono modellare esattamente gli interi macchina come bit-vector, ed è così che SAGE ragiona sul codice x86.
- (*Sviste*: \`int x,y\` non è una lista di parametri valida e \`m\` non ha un tipo di ritorno. Sulla slide il segno meno in \`y = y - x\` è un trattino lungo; in C vero deve essere il \`-\` ASCII.)

### Slide 23 · Symbolic execution for test generation

> - Symbolic execution can be used to automatically generate test cases with good coverage
> - *Basic idea*: instead of working with concrete values, variables are given symbolic values and the program is executed with these symbolic values to see if certain points in the program are reached
> - Drawback of symbolic execution
>   - It is very expensive
>   - “state explosion” with loops
> - SAGE mitigates this by using a single symbolic execution to generate many test inputs for many execution paths

**Approfondimento.** Perché l'esecuzione simbolica non sostituisce semplicemente il testing:

- **Esplosione dei percorsi.** Ogni ramo che dipende dall'input raddoppia il numero di percorsi: 30 \`if\` indipendenti danno circa un miliardo di percorsi, e un ciclo il cui numero di iterazioni dipende dall'input dà un percorso per ogni conteggio possibile, senza limite.
- **Risolvere costa.** Ogni path condition è una domanda a un solver, e alcuni vincoli (aritmetica non lineare, funzioni hash, virgola mobile) sono difficili o impossibili da risolvere.
- **L'ambiente.** System call, librerie e sistema operativo vanno modellati o eseguiti concretamente.

La risposta pratica è l'esecuzione **concolica** (concreta + simbolica, o *dynamic symbolic*), già incontrata nella Lezione 6, slide 30 (DART e CUTE nel 2005, poi KLEE e SAGE): eseguire il programma su un input concreto, registrare i vincoli simbolici dei rami lungo quell'unico percorso, poi negarli per ottenere input per i percorsi vicini. Dove i vincoli sono troppo difficili, si usano invece i valori concreti, così il metodo non si blocca mai. La **generational search** di SAGE prende un'esecuzione, la cui path condition ha *n* vincoli, e produce in un colpo *n* nuovi input, uno per ogni vincolo negato: molti test da una sola esecuzione simbolica, che è il punto dell'ultima voce. Le slide 24-26 la mostrano all'opera.

### Slide 24-26 · SAGE example symbolic execution / SAGE example

\`\`\`c
void top(char input[4]) {
    int cnt = 0;
    if (input[0] == 'b') cnt++;
    if (input[1] == 'a') cnt++;
    if (input[2] == 'd') cnt++;
    if (input[3] == '!') cnt++;
    if (cnt >= 3) crash();
}
\`\`\`

> (24) Which would be interesting test cases and how to find them?
>
> (25) SAGE executes the code for some concrete input, say ‘good’
>
> It then collects path constraints [i₀ != ‘b’, i₁ !=‘a’, …] for an arbitrary symbolic input, say i₀i₁i₂i₃
>
> (26) Based on this one execution, combining all these constraints now yields 16 test cases
>
> Note: the initial execution with input ‘good’ was not very interesting, but the other ones are

![Lezione 25, pagina 26](L25_p26.webp "50% 1400x560")

**Figura (pagina 26).** Un albero binario di tutti i percorsi di \`top\`. Dalla radice, ogni livello si divide su un carattere dell'input: il lato sinistro mantiene il vincolo osservato nell'esecuzione con \`good\` (i₀ != ‘b’, poi i₁ != ‘a’, i₂ != ‘d’, i₃ != ‘!’), il lato destro lo nega (i₀ = ‘b’, …). Le 16 foglie, da sinistra a destra, sono etichettate con l'input che segue ciascun percorso e, sopra, con il valore finale di \`cnt\`: good 0, goo! 1, godd 1, god! 2, gaod 1, gao! 2, gadd 2, gad! 3, bood 1, boo! 2, bodd 2, bod! 3, baod 2, bao! 3, badd 3, bad! 4. Le etichette dei lati sono scritte solo lungo il percorso più a sinistra e quello più a destra; a destra la terza e la quarta etichetta dicono "i₁ = ‘d’" e "i₂ = ‘!’" dove dovrebbero dire i₂ e i₃, e quella in basso a sinistra è scritta "I₃".

**Analisi del codice.** Il codice è l'esempio dell'articolo che ha presentato SAGE (Godefroid, Levin e Molnar, "Automated Whitebox Fuzz Testing", NDSS 2008); lo stesso codice compare nelle slide 24 e 25.

- *Che cosa fa.* Conta quanti dei quattro caratteri coincidono con \`bad!\` e va in crash quando ne coincidono almeno tre.
- *Input casuale.* Un input casuale di 4 byte va in crash con probabilità circa 4 × (1/256)³ ≈ 2,4 × 10⁻⁷, circa una su quattro milioni. Mutare \`good\` a caso non è molto meglio.
- *SAGE.* L'esecuzione con \`good\` prende il lato "diverso" di tutti e quattro i test, quindi la sua path condition è i₀ != ‘b’ ∧ i₁ != ‘a’ ∧ i₂ != ‘d’ ∧ i₃ != ‘!’ (l'esecuzione in sé non è interessante: \`cnt\` vale 0, come dice la nota). Mantenere o negare ciascuno dei quattro vincoli dà le 2⁴ = 16 combinazioni dell'albero, ciascuna risolta in un input che segue quel percorso: 16 casi di test, uno per percorso, di cui cinque (gad!, bod!, bao!, badd, bad!) raggiungono \`crash()\`.
- *Generational search.* SAGE non risolve tutte le combinazioni in una volta: da \`good\` nega a turno ogni vincolo e ottiene quattro nuovi input (bood, gaod, godd, goo!); da ciascuno di questi nega i vincoli successivi a quello che ha cambiato, e così via. La ricerca copre i 16 percorsi in quattro generazioni (1, 4, 6, 4 e 1 input), e i primi input che provocano il crash compaiono nella terza.

### Slide 27 · SAGE successful?

> SAGE proved successful at uncovering security bugs
>
> - Microsoft Security Bulletin MS07-017 aka CVE-2007-0038 : Critical
> - Vulnerabilities of GDI could allow remote code execution
> - Stack-based buffer overflow in the animated cursor code in Microsoft Windows 2000 SP4 through Vista allows remote attackers to execute arbitrary code or cause denial of service …
> - Security vulnerability in parsing the ANI-format. SAGE generated a well formed ANI file triggering the bug, without knowing the ANI format
> - First experiments also found bugs in handling a compressed file format, media file formats, and generated 43 test cases to crash Office 2007
> - https://redmondmag.com/articles/2011/07/21/microsoft-credits-sage-for-finding-software-security-flaws.aspx

**Approfondimento.**

- **Il bug ANI** (MS07-017, aprile 2007): Windows analizzava i file dei cursori animati (\`.ani\`) quando li mostrava, per esempio in una pagina web o in un'email, e copiava un blocco dell'header, la cui dimensione era presa dal file, in un buffer di dimensione fissa sullo stack. Fu sfruttato in attacchi reali prima della patch, ed era una variante di un difetto simile già corretto nel 2005 (MS05-002): esattamente il tipo di variante che uno strumento automatico trova e che una revisione umana della vecchia patch non vede.
- **Senza conoscere il formato**: SAGE partiva da un file valido e ricavava i nuovi input dai vincoli del codice di parsing, quindi era il parser stesso a "insegnargli" il formato.
- **Su larga scala**: Microsoft ha fatto girare SAGE di continuo su centinaia di macchine durante lo sviluppo di Windows 7, e secondo i suoi autori (Godefroid, Levin e Molnar, *Communications of the ACM*, 2012) ha trovato circa un terzo di tutti i bug scoperti con il fuzzing di file in quel periodo, dopo che gli altri fuzzer erano già stati eseguiti.

## Fuzzing evolutivo (pagine 28-29)

### Slide 28 · Evolutionary Fuzzy Testing

> Downside of generation-based fuzzing
>
> - Lots of work to write code to do the fuzzing, even if you use tools to generate this code based on some grammar
>
> Downside of mutation-based fuzzer
>
> - Chance that random changes in input hits interesting cases is small
>
> \`afl\` (American Fuzzy Lop) takes an *evolutionary approach* to learn interesting mutations based on measuring code coverage
>
> - Basic idea: if a mutation of the input triggers a new execution path through the code, then it is an interesting mutation and is kept; if not it is discarded
> - By trying mutations of the input and observing their effect on code coverage, \`afl\` can learn what interesting inputs are

**Approfondimento.** **afl** (Michał Zalewski, 2013, chiamato come una razza di coniglio) funziona come la selezione naturale su una popolazione di input:

1. La *popolazione* è una coda di input, inizialmente i seed.
2. Ogni input viene *mutato* molte volte (slide 29).
3. Ogni mutante viene eseguito sul programma strumentato, che registra il codice che ha coperto.
4. *Selezione*: un mutante che copre qualcosa di nuovo (un nuovo arco del grafo del flusso di controllo, o un arco noto percorso un numero diverso di volte) viene aggiunto alla coda; tutti gli altri vengono scartati.

La copertura è la funzione di fitness, quindi la popolazione si sposta, una mutazione utile alla volta, verso input che scendono più a fondo nel programma, cosa che né un generatore scritto a mano né le mutazioni alla cieca ottengono a basso costo. La dimostrazione più nota è il "pulling JPEGs out of thin air" di Zalewski (2014): avviato su un decoder JPEG con un file che conteneva solo la parola "hello", afl produsse immagini JPEG valide dopo un giorno o due, avendo imparato il formato solo da quali input raggiungevano codice nuovo. afl e i suoi successori (AFL++, libFuzzer, honggfuzz) sono oggi gli strumenti standard; OSS-Fuzz di Google li fa girare di continuo su più di mille progetti open source e a maggio 2025 aveva aiutato a trovare e correggere più di 13.000 vulnerabilità e 50.000 bug. Echidna (slide 5) usa lo stesso feedback: tiene le sequenze di transazioni che aumentano la copertura.

### Slide 29 · afl

> - Supports programs written in C/C++/ObjectiveC
> - Code instrumented to observe execution paths
>   - If source code available, by using a modified compiler
>   - If source code is not available by running code in emulator
> - Code coverage represented as a 64KB bitmap, where control flow jumps are mapped to changes in this bitmap
>   - Different executions could result in the same bitmap but chances are small
> - Mutation strategies include: bit flips, incrementing/decrementing integers, using pre-defined interesting integer values such as 0, -1, MAX_INT, …, deleting/combining/zeroing input blocks
>
> NO need to specify the input format !

**Approfondimento.** Come funziona afl al suo interno.

- **Strumentazione.** Con il codice sorgente, i wrapper del compilatore di afl (\`afl-gcc\`, \`afl-clang-fast\`) aggiungono qualche istruzione a ogni blocco base del programma; senza, il programma gira in un emulatore QEMU modificato che fa la stessa cosa a tempo di esecuzione, alcune volte più lentamente.
- **La bitmap.** Ogni blocco base riceve un identificatore casuale; a ogni salto la strumentazione aggiorna la mappa condivisa di 64 KB nella posizione \`current ^ (previous >> 1)\`, così ogni *arco* (da un blocco al successivo) ha il suo contatore. I contatori sono raggruppati in fasce (1, 2, 3, 4-7, 8-15, …, 128+ passaggi), così anche eseguire un ciclo molte più volte conta come comportamento nuovo. Due archi diversi possono cadere nella stessa posizione della mappa (una collisione), ma con 65.536 posizioni è raro per programmi di dimensioni normali, ed è la sottovoce della slide.
- **Mutazioni.** Prima una fase deterministica su ogni input (inversioni di bit e di byte in sequenza, aggiunta e sottrazione di piccoli numeri, sovrascrittura con valori interessanti come 0, -1, 127, 255, \`MAX_INT\`), poi una fase "havoc" di mutazioni casuali sovrapposte, e lo *splicing* di due input della coda in uno solo: il "combining" della slide. Per i formati con parole chiave si possono aggiungere dizionari di token (slide 12).
- **Nessun formato di input.** Tutta la conoscenza del formato viene dal feedback; è questo il vantaggio rispetto al fuzzing basato sulla generazione (slide 17-18). La debolezza che resta è quella della slide 20: un controllo come \`x == 0x12345678\` non dà alcuna ricompensa di copertura parziale, e i fuzzer moderni lo attaccano spezzando i confronti in singoli byte o chiamando un motore concolico quando si bloccano (il fuzzing ibrido, come nella Lezione 6, slide 30).

## Conclusioni (pagina 30)

### Slide 30 · Conclusions

> - Fuzzing is a good technique to find an interesting class of security flaws
> - The bottleneck: how to do smart fuzzing without too much effort
> - Current approaches include
>   - Whitebox fuzzing based on symbolic execution
>   - Evolutionary mutation-based (grey box) fuzzing
>   - Black box (mutational and generation)
> - Emerging generation of tools that not only tries to find security flaws but also to build exploits for them

**Approfondimento.** La lezione in pochi punti.

- La *classe interessante* è quella dei difetti che un oracolo economico riesce a vedere: crash, blocchi ed errori di memoria nel codice che analizza input non fidati. I difetti logici (un controllo di autorizzazione mancante, un prezzo sbagliato) si trovano solo se l'oracolo conosce la regola, cioè se qualcuno scrive la proprietà, come con le asserzioni e le proprietà di Echidna (slide 5).
- I tre approcci differiscono per quanto sanno del programma: nulla (black box: mutazione o generazione da un modello dell'input), il feedback della copertura dalla strumentazione (grey box: afl), il codice completo attraverso l'esecuzione simbolica (white box: SAGE). In pratica si combinano.
- *Generazione di exploit*: nella DARPA Cyber Grand Challenge del 2016, sistemi completamente automatici trovavano vulnerabilità in programmi sconosciuti, scrivevano exploit e li correggevano, in gara fra loro; il vincitore, Mayhem (ForAllSecure, nato da ricerche alla Carnegie Mellon), combinava esecuzione simbolica e fuzzing. Più di recente, Google ha usato modelli linguistici per scrivere i fuzz target per OSS-Fuzz e per cercare vulnerabilità, trovando bug reali in progetti come OpenSSL e SQLite (2024).
`;export{e as default};