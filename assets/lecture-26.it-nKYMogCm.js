var e=`La Lezione 26 passa dal testing (Lezioni 24 e 25), che prova alcune esecuzioni, alla **verifica dei programmi**, che dimostra una proprietà per tutte. Elenca ciò che serve alla verifica (una semantica formale del linguaggio, un linguaggio di specifica, una logica dei programmi e uno strumento), mostra come le proprietà si scrivono come **asserzioni**, **precondizioni e postcondizioni** e **invarianti di ciclo**, e perché i cicli, le chiamate di metodo su uno heap condiviso e la concorrenza rendono difficile il ragionamento. Presenta poi la tecnica standard, la **generazione delle condizioni di verifica**: un VCGen calcola le **precondizioni più deboli** (weakest precondition) all'indietro lungo il grafo del flusso di controllo, tagliato agli invarianti di ciclo, e passa le formule risultanti a un dimostratore di teoremi, come mostra passo per passo un esempio svolto. La seconda parte introduce **JML**, il Java Modeling Language: contratti scritti come commenti Java speciali (\`requires\`, \`ensures\`, \`signals\`, \`invariant\`, \`non_null\`, \`assert\`, \`loop_invariant\`), gli strumenti che li controllano a tempo di esecuzione o li dimostrano, e le proprietà di sicurezza che possono esprimere. La terza parte si chiede chi verifica i verificatori: la risposta è una semantica formale del linguaggio in un proof assistant, come nel progetto Mobius, dove la Java Virtual Machine è stata formalizzata in **Coq** (Bicolano) e usata per dimostrare la correttezza di type checker, generatori di condizioni di verifica e compilatori. Le slide sono 46.

## Che cos'è la verifica dei programmi (pagine 1-7)

### Slide 1 · Frontespizio

> **Security in Software Applications**
>
> Program Verification

### Slide 2 · Overview

> - Program Verification using Verification Condition Generators
> - JML - a formal specification language for Java
> - Verifying the verifiers
>
> VCGen : a common sub-component of an automated program verifier that synthesizes formal verification conditions by analyzing a program's source code

**Approfondimento.** Le tre parti della lezione. Un **verification condition generator** (VCGen) è la parte di un verificatore di programmi che trasforma la domanda "questo programma annotato è corretto?" in un insieme di formule puramente logiche, le **condizioni di verifica**: se sono tutte valide (vere per ogni valore delle loro variabili), il programma soddisfa le sue annotazioni. Il VCGen non ha bisogno di ingegno, perché segue la struttura del codice; la parte difficile, dimostrare le formule, è lasciata a un dimostratore di teoremi (slide 17). La maggior parte dei verificatori deduttivi è costruita così: ESC/Java2 e OpenJML per Java (slide 36), il plug-in WP di Frama-C per il C, Dafny e Boogie di Microsoft Research, e VCC (slide 24).

### Slide 3 · Program verification

> - Formally proving (in the mathematical logical sense) that a program satisfies some property
>   - eg that it does not crash, always terminates, never terminates, meets some functional specification, meets some security requirement
>   - for all possible executions: ie all possible inputs, all possible scheduling of parallel threads,....
> - NB in industry, the term verification is used for testing but testing provides only *weaker* guarantees
>   - because testing will only try some executions
>   - except in rare case where you can do exhaustive testing

**Approfondimento.** La verifica dà una garanzia per **ogni** esecuzione, mentre il testing la dà solo per le esecuzioni che prova.

- Le proprietà della slide sono di tipi diversi. *Does not crash* e *meets some security requirement* sono tipicamente proprietà di **safety**: qualcosa di brutto non succede mai. *Always terminates* è una proprietà di **liveness**: qualcosa di buono prima o poi succede. *Never terminates* è ciò che si richiede ai programmi che devono continuare a girare, come un sistema operativo o il ciclo principale di un server, per i quali fermarsi è il fallimento (un denial of service).
- *All possible executions* comprende tutti gli input e, per i programmi concorrenti, tutti i modi in cui lo scheduler può intercalare i thread: una race condition (Lezione 11) può presentarsi in un intercalamento su un milione, che il testing non incontrerà quasi mai.
- *La verifica nell'industria*: in molte aziende "verifica" è un nome per il testing ("V&V", verification and validation, è spesso il nome del reparto test). In questa lezione la parola ha il suo senso matematico: una dimostrazione.
- *Garanzie più deboli*: nelle celebri parole di Edsger Dijkstra (1970), "program testing can be used to show the presence of bugs, but never to show their absence".
- Il *testing esaustivo* è una dimostrazione per enumerazione, possibile solo quando lo spazio degli input è piccolo: una funzione di un intero a 32 bit ha circa 4,3 miliardi di input, che un computer può provare in pochi minuti, e lo si è fatto, per esempio, per controllare funzioni in virgola mobile a precisione singola su ogni input possibile. Con due interi a 32 bit i 2⁶⁴ casi sono già fuori portata.

### Slide 4 · What do we need for program verification?

> 1. a formal semantics of the programming language
> 2. a specification language to express properties
> 3. a logic to reason about programs and specifications
>    - aka a program logic
> 4. a verification tool to support all this
>
> The sub-field of computer science that investigates this is called formal methods

**Approfondimento.** I quattro ingredienti.

1. Una **semantica formale** definisce matematicamente che cosa fa ogni costrutto del linguaggio: che cosa significa \`x = x + 1\` per gli interi a 32 bit, quando viene lanciata un'eccezione, che cosa fa allo heap una chiamata di metodo. Senza di essa, "il programma è corretto" non ha un significato preciso. Le semantiche hanno diversi stili: *operazionale* (una macchina astratta che esegue il programma passo per passo, lo stile delle slide 44-46), *assiomatica* (le regole di una logica dei programmi) e *denotazionale* (i programmi come funzioni matematiche).
2. Un **linguaggio di specifica** esprime le proprietà da dimostrare: asserzioni, precondizioni e postcondizioni, invarianti (slide 6). Per Java è JML (slide 27-37); per il C, ACSL, il linguaggio di Frama-C.
3. Una **logica dei programmi** dà le regole per ragionare sui programmi insieme alle loro specifiche. La classica è la **logica di Hoare** (Tony Hoare, 1969), le cui affermazioni sono le *triple di Hoare* \`{P} S {Q}\`: se la precondizione \`P\` vale prima dell'istruzione \`S\` e \`S\` termina, la postcondizione \`Q\` vale dopo (Lezione 3, slide 51). Robert Floyd (1967) aveva introdotto la stessa idea sui diagrammi di flusso, con asserzioni attaccate agli archi del grafo, che è l'immagine delle slide 19-21.
4. Uno **strumento di verifica** applica le regole meccanicamente: la dimostrazione di un programma reale è troppo lunga e dettagliata per essere fatta, o controllata, a mano.

**Metodi formali** è il nome dell'intero campo: tecniche con basi matematiche per specificare, sviluppare e verificare software e hardware.

### Slide 5 · What do we need for program verification?

> For the program

\`\`\`java
...
x[4] = false;
...
\`\`\`

> we might want to verify that here \`x\` is not null and \`4\` is within the array bounds (and that \`x\` is a Boolean array)
>
> - Proving absence of runtime exceptions (or, in an unsafe language like C, the absence of undefined behavior) is a great bottom-line specification to start verification!
> - Typing is a simple form of program verification, for a limited and relatively weak class of properties, eg “\`x\` is a byte array”
>
> A type checker is an automated program verifier for this class of properties.

**Analisi del codice.** Sulla slide una freccia verde va dalla parola "here" alla riga \`x[4] = false;\`.

- *Che cosa fa.* L'istruzione memorizza \`false\` nel quinto elemento dell'array \`x\`.
- *Che cosa può andare storto.* In Java devono valere tre condizioni perché venga eseguita normalmente: \`x\` non è \`null\` (altrimenti una \`NullPointerException\`), l'array ha almeno cinque elementi, \`x.length > 4\` (altrimenti una \`ArrayIndexOutOfBoundsException\`), e \`x\` è un array di booleani (altrimenti il programma non compila nemmeno). In C i primi due fallimenti sarebbero comportamento indefinito: la dereferenziazione di un puntatore nullo, o una scrittura fuori dai limiti, cioè un buffer overflow (Lezione 3).

**Approfondimento.**

- L'**assenza di eccezioni a runtime** è un buon primo obiettivo perché non richiede alcuna specifica da parte del programmatore: è il linguaggio stesso a dire che cos'è un errore. Eppure dimostrarla esclude le dereferenziazioni di null, gli accessi fuori dai limiti, le divisioni per zero e i cast falliti, che stanno dietro a molte vulnerabilità. Per il C, l'obiettivo corrispondente è l'assenza di comportamento indefinito, che comprende i buffer overflow e l'overflow degli interi con segno; strumenti come Frama-C e Astrée lo dimostrano per codice reale (Astrée è stato usato sul software di controllo di volo degli aerei Airbus).
- **La tipizzazione come verifica.** Un tipo è una specifica ("\`x\` è un array di byte"), e un type checker dimostra automaticamente che l'intero programma la rispetta (Lezione 19, parte 2). Copre solo una classe limitata di proprietà, ma funziona su ogni programma, non richiede annotazioni oltre alle dichiarazioni, ed è abbastanza veloce da girare a ogni compilazione; nelle parole di Robin Milner (1978), "well-typed programs cannot go wrong". La verifica dei programmi estende la stessa idea a proprietà più ricche, al prezzo di annotazioni e di dimostrazioni molto più difficili.

### Slide 6 · How to specify what we want to verify?

> A common way to write we want to verify is using assertions, ie properties that hold at specific program points

\`\`\`java
...
// assert x != NULL && x.length > 4;
  x[4] = false;
...
\`\`\`

> Assertions written as annotations in code are also useful for testing, and for generating bug reports.
>
> For methods or procedures, we can give pre- and post-conditions

**Analisi del codice.**

- L'asserzione, scritta come commento subito prima dell'istruzione, enuncia esattamente la condizione della slide 5 perché \`x[4] = false;\` sia sicura: \`x\` non è null e ha più di quattro elementi. L'ordine conta: grazie al cortocircuito di \`&&\`, \`x.length\` viene valutato solo quando \`x\` non è null, quindi l'asserzione stessa non può lanciare un'eccezione.
- \`NULL\` è la grafia del C; il letterale Java è \`null\`. Le slide mescolano i due stili, perché l'idea è la stessa in entrambi i linguaggi.
- Scritta come commento, l'asserzione viene ignorata dal compilatore, quindi il programma resta invariato; la legge un verificatore, o un runtime assertion checker (slide 28).

**Approfondimento.** Un'**asserzione** è una proprietà che deve valere ogni volta che l'esecuzione raggiunge un dato punto ("a common way to write we want to verify" significa "un modo comune di scrivere ciò che vogliamo verificare").

- *Per la verifica*, ogni asserzione è un obbligo di dimostrazione: dimostrare che vale in ogni esecuzione che la raggiunge. Una volta dimostrata, si può usare come ipotesi per il codice che segue.
- *Per il testing*, la stessa asserzione viene controllata a tempo di esecuzione e trasforma uno stato silenziosamente sbagliato in un fallimento immediato e preciso (il test in linea, Lezione 24, slide 6; le annotazioni come oracolo di test, Lezione 25, slide 5). Un'asserzione fallita è anche una buona segnalazione di bug, perché dice quale proprietà è fallita e dove.
- *Precondizioni e postcondizioni* sono asserzioni attaccate a un metodo. La **precondizione** deve valere quando il metodo viene chiamato: è un obbligo di chi chiama. La **postcondizione** deve valere quando il metodo ritorna: è un obbligo del metodo. Insieme formano un **contratto**, l'idea del *design by contract* di Bertrand Meyer (il linguaggio Eiffel, 1986), su cui è costruito JML (slide 27 e 30). I contratti rendono la verifica **modulare**: ogni metodo viene verificato una volta rispetto al proprio contratto, e ogni chiamata viene verificata usando solo il contratto del metodo chiamato, non il suo codice (slide 10-14).

### Slide 7 · How to verify?

> *Is the assertion below always true?*

\`\`\`java
...
if (x < y) { int z; z = y; y = x; x = z;}
// assert y <= x
\`\`\`

> *How do you verify this?*
>
> - You follow all paths in the control flow graph, and check that for each path the property holds using normal logical reasoning
>
> Two ways to formalize this reasoning process
>
> - weakest precondition (or strongest postconditions)
> - symbolic execution

**Analisi del codice.**

- *Che cosa fa.* Se \`x < y\`, i tre assegnamenti scambiano \`x\` e \`y\`, usando \`z\` come variabile temporanea.
- *L'asserzione è vera?* Sì, lungo entrambi i percorsi del grafo del flusso di controllo. Se \`x < y\`, dopo lo scambio il nuovo \`y\` è il vecchio \`x\` e il nuovo \`x\` è il vecchio \`y\`, quindi \`y < x\`, e in particolare \`y <= x\`. Altrimenti vale già \`x >= y\`, non cambia nulla, e \`y <= x\` vale.
- *Con le precondizioni più deboli* lo stesso ragionamento diventa meccanico. Andando all'indietro da \`y <= x\` attraverso lo scambio: prima di \`x = z\` l'asserzione deve dire \`y <= z\`; prima di \`y = x\`, \`x <= z\`; prima di \`z = y\`, \`x <= y\`. L'\`if\` richiede allora \`(x < y ⟹ x <= y) ∧ (!(x < y) ⟹ y <= x)\`, ed entrambe le implicazioni sono sempre vere: la precondizione più debole è \`true\`, quindi l'asserzione vale qualunque siano i valori iniziali.

**Approfondimento.**

- *Seguire tutti i percorsi* funziona qui perché ce ne sono solo due. In generale il numero di percorsi cresce in modo esponenziale con il numero di istruzioni \`if\`, e i cicli lo rendono infinito (slide 8), quindi il ragionamento logico va organizzato in modo da non enumerare i percorsi uno per uno.
- I due modi di formalizzarlo:
  - La **precondizione più debole** (*weakest precondition*; Edsger Dijkstra, 1975). Per un'istruzione \`S\` e una postcondizione \`Q\`, \`wp(S, Q)\` è la condizione più debole sullo stato iniziale che garantisce che \`S\` termini in uno stato che soddisfa \`Q\`. Si calcola all'indietro con regole semplici: \`wp(x = e, Q)\` è \`Q\` con \`e\` sostituito a \`x\`; \`wp(S1; S2, Q) = wp(S1, wp(S2, Q))\`; per un \`if\`, \`(b ⟹ wp(S1, Q)) ∧ (!b ⟹ wp(S2, Q))\`. La **postcondizione più forte** (*strongest postcondition*) va invece in avanti dalla precondizione (slide 23).
  - L'**esecuzione simbolica** (James King, 1976) esegue il programma su valori simbolici e raccoglie le condizioni di ogni percorso, come nella Lezione 25, slide 21-23. Gli strumenti di testing la usano per *trovare* un input per ogni percorso; un verificatore la usa per *dimostrare* la proprietà lungo ogni percorso.

## Complicazioni: cicli, heap e concorrenza (pagine 8-16)

### Slide 8 · Complication 1 : cycles

> *Is the assertion below always true?*

\`\`\`java
...
int i = x-y;
while (i > 0) { y++;
                i--;
              }
// assert y >= x
\`\`\`

> We can’t follow all paths through the control flow graph, as the graph contains a cycle.
>
> We need a loop invariant.

**Analisi del codice.**

- *Che cosa fa.* \`i\` parte dalla differenza \`x - y\`; il ciclo incrementa \`y\` e decrementa \`i\` finché \`i\` non è più positivo. Se \`x > y\` gira \`x - y\` volte e termina con \`y == x\`; altrimenti non gira affatto, e \`y >= x\` vale già.
- *La difficoltà.* L'asserzione è vera, ma seguire i percorsi non funziona più: il ciclo può girare 0, 1, 2, … volte, quindi il grafo del flusso di controllo ha un ciclo e infiniti percorsi, e controllarne alcuni non dimostra nulla sugli altri.
- *La risposta*, nella prossima slide, è un **invariante di ciclo**: una proprietà che vale ogni volta che l'esecuzione raggiunge il test del ciclo. Riassume tutte le iterazioni in una formula, così il ciclo si può verificare senza srotolarlo.

### Slide 9 · Complication 1 : cycles

> *Is the assertion below always true?*

\`\`\`java
...
int i = x-y; // so y+i == x
while (i > 0) { y++; // now y+i == x+1
                i--; // now y+i == x
              }
// now i <= 0 (because we exited the while loop)
// and y+i == x (because it is the loop invariant)
//and therefore y >= x
\`\`\`

> Once we realise that \`y+i == x\` is a loop invariant, we can split the graph in a finite number of segments, and check that each segments meets the specification

**Analisi del codice.** I commenti sono la dimostrazione, passo per passo.

- *Inizializzazione.* Dopo \`int i = x-y;\`, \`y+i == y+(x-y) == x\`: l'invariante vale prima del primo test.
- *Conservazione.* Si supponga \`y+i == x\` all'inizio di un'iterazione. \`y++\` lo rende \`y+i == x+1\`, e \`i--\` ripristina \`y+i == x\`: l'invariante vale di nuovo al test successivo.
- *Uscita.* Il ciclo termina quando \`i <= 0\`, e l'invariante vale ancora, quindi \`y == x - i >= x\`: l'asserzione segue.
- *Segmenti.* Tagliando il grafo al test del ciclo restano tre pezzi finiti e aciclici: dall'inizio al test del ciclo (inizializzazione), il corpo da test a test (conservazione), e dal test all'asserzione (uscita). Ogni pezzo si controlla una volta, con l'invariante come ipotesi al suo inizio o come obbligo alla sua fine. È ciò che la slide intende con dividere il grafo in un numero finito di segmenti, ed è ciò che un VCGen fa automaticamente (slide 20-22).
- *Interi macchina.* Il ragionamento usa gli interi matematici, ma l'\`int\` di Java ricomincia da capo in caso di overflow. Con \`x = 2147483647\` (il più grande \`int\`) e \`y = -1\`, \`x-y\` va in overflow a \`-2147483648\`, il ciclo non gira, e alla fine \`y == -1 < x\`: l'asserzione fallisce. L'equazione \`y+i == x\` vale ancora modulo 2³², ma \`i <= 0\` non implica più \`y >= x\`. Un verificatore per il Java reale deve modellarlo, ed ESC/Java2, OpenJML e KeY lo fanno; è anche per questo che l'assenza di integer overflow è una delle proprietà a runtime che vale la pena dimostrare (un overflow in un controllo di dimensione è il bug della Lezione 8, slide 31).
- *Terminazione.* L'invariante dimostra solo la correttezza *parziale*: se il ciclo termina, l'asserzione vale. Dimostrare che termina richiede una **variante** (variant), una quantità che diminuisce a ogni iterazione e non può diminuire per sempre: qui \`i\`, che scende di uno restando positivo. JML la scrive con una clausola \`decreasing\`.

### Slide 10 · Complication 2 : modularity & the heap

> Programming languages offer procedure or methods for modularity.
>
> This complicates reasoning

\`\`\`java
...
x = 5;
p();
// assert x == 5
\`\`\`

> *Is the assertion always true?*

**Analisi del codice.** Se l'asserzione vale dipende da \`p\` e da dove vive \`x\`: se \`p\` può raggiungere \`x\` e lo cambia, l'asserzione fallisce, e da questo solo codice il verificatore non può saperlo.

- Sostituire la chiamata con il codice di \`p\` non scala, ed è impossibile per i metodi ricorsivi, per i metodi ridefiniti nelle sottoclassi e per il codice caricato in seguito. La verifica è quindi **modulare**: \`p\` ha un contratto, e il chiamante viene verificato rispetto al solo contratto (slide 6).
- Il contratto deve allora dire anche che cosa \`p\` può cambiare: una **frame condition**, la clausola \`assignable\` di JML (per esempio \`//@ assignable \\nothing;\` per un metodo che non cambia alcuno stato esistente). Le prossime slide mostrano perché il frame è facile da enunciare per le variabili locali e difficile per lo heap.

### Slide 11 · Complication 2 : modularity & the heap

> If \`x\` is on the stack, the assertion is always true

\`\`\`java
  proc m() { int x;
  x = 5; p();
  // assert x == 5
}
\`\`\`

> because \`x\` is out of scope for \`p()\`
>
> - *assuming that we are in a memory-safe language: if p contains buffer overflows, all bets are off!*

**Analisi del codice.**

- \`x\` è una variabile locale di \`m\` (\`proc m()\` è pseudocodice per una procedura), memorizzata nello stack frame di \`m\`. Java non permette di prendere l'indirizzo di una variabile locale, quindi \`p\` non ha modo di nominare o raggiungere \`x\`: qualunque cosa faccia \`p\`, \`x\` vale ancora 5, e l'asserzione vale senza sapere nulla di \`p\`.
- *All bets are off*: in C, \`p\` potrebbe comunque cambiare \`x\` attraverso un puntatore vagante, o attraverso un buffer overflow che scrive sopra lo stack frame di \`m\` (Lezione 3); e se \`m\` avesse passato prima \`&x\` a qualche funzione, \`p\` potrebbe persino raggiungerla legittimamente. Lo scope è una garanzia solo in un linguaggio con memory safety (Lezione 19).

### Slide 12 · Complication 2 : modularity & the heap

> If \`x\` is on the heap, things become tricky
>
> - even in a safe programming language!
>
> *In Java, will the assertion below always hold?*

\`\`\`java
x = 5;
o.p();
// assert x == 5
\`\`\`

**Analisi del codice.** Se \`x\` è un campo (dell'oggetto corrente, o un campo statico), vive sullo heap, e qualunque codice che abbia un riferimento al suo oggetto può cambiarlo. Quindi \`o.p()\` potrebbe cambiare \`x\`, anche se Java ha la memory safety: la memory safety garantisce che \`p\` acceda alla memoria solo attraverso riferimenti validi, non *quali* oggetti può raggiungere. Le prossime due slide mostrano due modi in cui l'asserzione può fallire.

### Slide 13 · Complication 2 : modularity & the heap

\`\`\`java
class A {
   static int x = 12;    // ie a class field

     public void m() { x = 5;
     o.p();
     // assert x == 5
   }
   ...
\`\`\`

> *Is the assertion below always true?*
>
> No, because \`o.p()\` might change \`A.x\`

**Analisi del codice.**

- \`x\` è un campo **statico**: ce n'è una sola copia, condivisa dall'intero programma. Non ha modificatori di accesso, quindi è package-private: qualunque codice nello stesso package può scrivere direttamente \`A.x = 7;\`, senza avere alcun riferimento a un oggetto \`A\`.
- \`o.p()\` esegue codice che può stare ovunque: qualunque sia la classe di \`o\`, il suo metodo \`p\`, un metodo chiamato da \`p\` o una ridefinizione in una sottoclasse caricata in seguito può assegnare \`A.x\`. Quindi l'asserzione può fallire.
- I campi statici mutabili sono variabili globali: rendono più difficili il ragionamento modulare, e la sicurezza. La Lezione 21, slide 9, dà la regola che vale anche qui: non fare affidamento sull'accesso di package, rendere privati tutti i campi.

### Slide 14 · Complication 2 : modularity & the heap

\`\`\`java
class A {
   int x = 12;

     public void m() {
       x = 5;
       o.p();
       // assert x == 5
   }
   ...
\`\`\`

> Assertion is not guaranteed to hold, because
>
> - \`o\` might be aliased to \`this\` and \`o.p()\` could change \`x\`
> - \`o\` might have a reference to \`this\` and then change \`x\`, via the reference if \`x\` is not private, or by invoking a method
> - ...

**Analisi del codice.** Ora \`x\` è un campo d'istanza dell'oggetto su cui gira \`m\`, e \`o.p()\` può comunque cambiarlo:

- *Aliasing.* \`o\` potrebbe essere lo stesso oggetto di \`this\` (per esempio dopo \`a.o = a;\` la chiamata \`a.m()\` gira con \`o == this\`). Allora \`o.p()\` è \`this.p()\`, e \`p\`, un metodo di \`A\` o di una sottoclasse, può assegnare \`x\`.
- *Un riferimento a \`this\`.* \`o\` potrebbe tenere un riferimento all'oggetto \`A\`, come un listener tiene un riferimento all'oggetto che serve. Attraverso quel riferimento \`p\` può scrivere direttamente il campo se \`x\` non è privato (qui è package-private), o chiamare un metodo di \`A\` che lo cambia. È una **callback**, lo schema dell'attacco di re-entrancy agli smart contract (Lezione 17, slide 4), in cui il contratto chiamato richiama il chiamante prima che questo abbia aggiornato il suo stato.
- Per verificare \`m\` in modo modulare, il contratto di \`p\` deve dire che cosa \`p\` può modificare, e il verificatore deve sapere quali oggetti possono essere alias. Il controllo degli alias e l'ownership (Lezione 22, slide 9-13) aiutano, garantendo che la rappresentazione interna di un oggetto non si possa raggiungere dall'esterno.

### Slide 15-16 · Complication 3 / Complication 3: concurrency & the heap

\`\`\`java
...
x = 5;
// assert x == 5
\`\`\`

> (15) *Is the assertion always true?*
>
> (16) *Is the assertion always true?*
>
> No, not if there is another thread running that may also be accessing \`x\`
>
> The problem, and possible solutions, are very similar to the problem of modular reasoning about procedures/methods.
>
> Solutions include separation logic, implicit dynamic frames, or ownership

**Analisi del codice.** La pagina 15 pone la domanda; la pagina 16 dà un titolo più preciso e la risposta. In un programma concorrente un altro thread può girare fra \`x = 5;\` e l'asserzione e scrivere \`x\`: l'asserzione può fallire anche senza alcuna chiamata. È la race condition della Lezione 11 e della Lezione 19, slide 34.

**Approfondimento.** Il problema è quello delle slide 12-14: codice che non si ha sotto gli occhi (là un metodo, qui un altro thread) può cambiare lo stato condiviso. Quindi anche le soluzioni sono simili: tutte dicono a quale parte dello heap può accedere ciascun pezzo di codice.

- La **separation logic** (John Reynolds e Peter O'Hearn, intorno al 2001-2002) estende la logica di Hoare con una *congiunzione separante* \`P * Q\`: lo heap si può dividere in due parti disgiunte, una che soddisfa \`P\` e l'altra \`Q\`. Il codice a cui viene data solo la parte che contiene \`x\` non può toccare nient'altro. La sua versione concorrente permette a ogni thread di possedere una parte disgiunta dello heap e di passarne la proprietà attraverso i lock. È usata nell'industria: l'analizzatore statico Infer di Meta si basa su di essa.
- Gli **implicit dynamic frames** (Smans, Jacobs e Piessens, 2009) danno al codice *permessi* espliciti per accedere ai campi, scritti \`acc(o.x)\`, che il verificatore segue mentre vengono passati fra metodi e thread (usati in verificatori come Chalice e Viper).
- L'**ownership** (Lezione 22): ogni oggetto ha un proprietario (un altro oggetto, o un thread), e solo il proprietario può accedervi. Rust applica questa idea in un linguaggio di largo uso: le sue regole di ownership e di borrowing permettono, per ogni valore, o un solo scrittore o più lettori alla volta, quindi le data race vengono rifiutate in compilazione.

## Generazione delle condizioni di verifica (pagine 17-23)

### Slide 17 · Program Verification using VCGen

> Standard approach for program verification: using Verification Condition Generator (VCGen):
>
> 1. Program is annotated with properties (the specification)
> 2. Verification Condition Generator produces a set of logical properties, the so-called verification conditions
> 3. If these verification conditions are true, the annotations are correct - i.e. the program satisfies the specification

![Lezione 26, pagina 17](L26_p17.webp "50% 1400x350")

**Figura.** La catena di strumenti, da sinistra a destra: il programma annotato ("annotated program", una pergamena gialla, cioè un documento), lo strumento "VCgen" (un riquadro verde), le "verification conditions" che produce (una seconda pergamena gialla) e il "(automated) theorem prover" (un riquadro verde), la cui risposta è "OK / Not OK".

**Approfondimento.**

- Il VCGen applica le regole della logica dei programmi (slide 21-22); il dimostratore di teoremi fa il ragionamento. Oggi i dimostratori automatici sono per lo più **solver SMT** come Z3 (Microsoft Research) e CVC5 (Lezione 25, slide 21-22). Quando falliscono, alcuni strumenti permettono all'utente di completare la dimostrazione in un proof assistant interattivo come Coq o Isabelle (slide 42).
- *OK* significa che ogni condizione di verifica è stata dimostrata: il programma soddisfa le sue annotazioni, supponendo che gli strumenti stessi siano corretti (slide 39-46). *Not OK* significa che qualche condizione non si è potuta dimostrare, e gli strumenti mostrano quale e da dove viene nel programma. La causa può essere un bug reale, un'annotazione sbagliata o troppo debole (spesso un invariante di ciclo non abbastanza forte da essere conservato), o un dimostratore che si è arreso su una condizione valida ma difficile: per il teorema di Rice (Lezione 7, slide 14-20), nessuno strumento può decidere ogni questione di questo tipo.

### Slide 18 · Program Verification using VCGen

\`\`\`java
//@ requires true;
//@ ensures \\result > 5;
public int example(int j)
{
  if (j < 8) { int i =
    2;
    while (j < 6*i){ j = j +
      i;
  }
}
return j;
}
\`\`\`

> These annotations give a pre- and postcondition that form the specification:
>
> on any input, this method will return a result greater than 5

**Analisi del codice.** Sulla slide una graffa blu raggruppa le due righe di annotazione e indica il testo a destra. Gli a capo strani (\`int i =\` / \`2;\` e \`j = j +\` / \`i;\`) vengono solo dalla colonna stretta della slide.

- *Specifica.* \`requires true\` significa che non c'è precondizione: il metodo deve funzionare per ogni \`int j\`. \`ensures \\result > 5\` dice che il valore restituito (\`\\result\` in JML) è maggiore di 5.
- *Che cosa fa.* Se \`j >= 8\`, il metodo restituisce \`j\` invariato. Altrimenti imposta \`i\` a 2 e somma \`i\` a \`j\` finché \`j >= 6*i\`, cioè \`j >= 12\`, poi restituisce \`j\`.
- *È corretto?* Sì: nel primo caso il risultato è almeno 8, nel secondo almeno 12. Le prossime tre slide mostrano come un VCGen lo dimostra meccanicamente.
- *Terminazione e overflow.* \`j\` cresce di 2 a ogni iterazione e il ciclo si ferma appena \`j >= 12\`, quindi termina sempre (da \`j = -2147483648\` servono circa un miliardo di iterazioni); \`j\` non supera mai 13, quindi \`j + i\` non può andare in overflow.

### Slide 19 · Verification using VCGen - (1) Program as a graph

\`\`\`java
//@ ensures \\result > 5;
public int example(int j)
{
  if (j < 8) { int i = 2;
    while (j < 6*i){
      j = j + i;
  }
}
return j;
\`\`\`

![Lezione 26, pagina 19](L26_p19.webp "50% 958x1159")

**Figura.** Il grafo del flusso di controllo di \`example\`. Da \`start\` il nodo \`if(j<8)\` ha due uscite: l'arco con l'etichetta \`j<8\` porta a \`int i=2\` e poi al test del ciclo \`while(j<6*i)\`; l'arco con l'etichetta \`!(j<8)\` va dritto a \`return j\`. Dal test del ciclo, l'arco \`j<6*i\` porta al corpo \`j=j+i\`, che torna al test del ciclo (il ciclo nel grafo); l'arco \`!(j<6*i)\` esce dal ciclo verso \`return j\`, che porta a \`end\`. Le etichette degli archi sono in verde.

**Analisi del codice.** Il metodo della slide 18, impaginato normalmente; la riga \`requires true\` è omessa perché è il valore predefinito (slide 33).

**Approfondimento.** Il **grafo del flusso di controllo** ha un nodo per ogni istruzione o test e un arco per ogni possibile trasferimento del controllo, etichettato con la condizione sotto cui viene preso. Ogni percorso nel grafo è una possibile esecuzione, e il ciclo che passa per \`j=j+i\` è il ciclo che va tagliato con un invariante (slide 9). Compilatori e analizzatori statici lavorano sulla stessa rappresentazione (Lezione 7).

### Slide 20 · Verification using VCGen - (2) add assertions

\`\`\`java
//@ ensures \\result > 5;
public int example(int j)
{
  if (j < 8) { int i = 2;
  /*@ loop_invariant
        i==2;
  @*/
    while (j < 6*i){
      j = j + i;
  }
}
return j;
\`\`\`

> Post: \`\\result > 5\`

![Lezione 26, pagina 20](L26_p20.webp "50% 960x1216")

**Figura.** Il grafo della slide 19 con tre nodi ora in arancione, ciascuno con la sua asserzione in rosso: \`start\` con la precondizione "Pre: true", il test del ciclo \`while(j<6*i)\` con "Loop inv: i==2", ed \`end\`, la cui postcondizione "Post: \\result > 5" è scritta sotto il codice a sinistra della slide.

**Analisi del codice.** La nuova annotazione \`/*@ loop_invariant i==2; @*/\` enuncia l'invariante di ciclo: ogni volta che viene valutato il test del ciclo, \`i\` vale 2.

- Vale la prima volta, perché \`int i = 2\` è appena stata eseguita, e si conserva, perché il corpo \`j = j + i\` non cambia \`i\`.
- È forte esattamente quanto serve: all'uscita, \`i == 2\` insieme a \`!(j < 6*i)\` dà \`j >= 12 > 5\`. Non serve alcun invariante su \`j\`, perché la condizione di uscita limita già \`j\`.
- JML si aspetta l'invariante subito prima del ciclo. Con la precondizione e la postcondizione, il grafo ha ora un'asserzione all'inizio, alla fine e sul suo unico ciclo, che è tutto ciò di cui il VCGen ha bisogno (slide 22).

### Slide 21 · Verification using VCGen - (3) compute VCs and check

![Lezione 26, pagina 21](L26_p21.webp "50% 1400x1003")

**Figura.** Il grafo della slide 20 con le precondizioni più deboli e le condizioni di verifica. La slide ha solo il titolo e questo schema.

- I nodi arancioni portano le asserzioni date, in rosso: "Pre: true" a \`start\`, "Loop inv: i==2" al test del ciclo e "Post: \\result > 5" a \`end\`.
- Gli altri nodi, ora ciano, portano le asserzioni calcolate, in blu: "Compute WP: j > 5" a \`return j\`, "Compute WP: i==2" a \`j=j+i\`, "Compute WP: true" a \`int i=2\` e "Compute WP: true" a \`if(j<8)\`.
- Tre riquadri a sinistra elencano le condizioni di verifica: "i==2 && !(j<6*i) ==> j>5", "i==2 && j<6*i ==> i==2" e "true ==> true".
- Dei segni di spunta rossi sugli archi mostrano i passi compiuti. Sui tre archi dove nasce una condizione di verifica (da \`start\` all'\`if\`, e i due archi che lasciano il test del ciclo), la spunta è disegnata sopra un punto interrogativo rosso.

**Approfondimento.** Il calcolo, all'indietro dalla postcondizione, con le regole della slide 7:

- \`return j\`: la postcondizione \`\\result > 5\`, con \`j\` al posto di \`\\result\`, dà **\`j > 5\`**.
- \`j=j+i\`: dopo il corpo viene il test del ciclo, dove l'invariante \`i==2\` deve valere di nuovo; sostituire \`j+i\` a \`j\` non lo cambia, quindi la WP è **\`i==2\`**.
- \`int i=2\`: anche questo è seguito dal test del ciclo, quindi la WP è l'invariante con \`2\` al posto di \`i\`, \`2==2\`, cioè **\`true\`**.
- \`if(j<8)\`: \`(j<8 ⟹ true) ∧ (!(j<8) ⟹ j>5)\`, e la seconda implicazione vale perché \`j >= 8\` implica \`j > 5\`: la WP è **\`true\`**.
- Al test del ciclo non si calcola alcuna WP: al suo posto c'è l'invariante, e due condizioni di verifica controllano che sia abbastanza buono. Se il ciclo continua, l'invariante e la condizione del ciclo devono implicare la WP del corpo: \`i==2 && j<6*i ==> i==2\`, banalmente vera (l'invariante si conserva). Se il ciclo esce, devono implicare la WP di \`return j\`: \`i==2 && !(j<6*i) ==> j>5\`, vera perché \`j >= 12\`.
- A \`start\`, la precondizione deve implicare la WP del primo nodo: \`true ==> true\`.

Tutte e tre le condizioni sono valide, quindi il metodo è corretto: ogni esecuzione che termina restituisce un valore maggiore di 5. Sono i due tipi di condizioni descritti nella prossima slide.

### Slide 22 · Verification condition generation

> Given a postcondition and loop invariants
>
> - compute an assertion Pₛ for every state s based on assertions Pₛ’ of the states s’ reachable from s
>   - key idea: if Pₛ holds in state s, and the program goes to state s’ then Pₛ’ will hold in that state s’
> - all that remains to be verified
>   - Pre ⟹P₀
>
>     the precondition specified in the program implies the assertion computed for the initial state
>   - Loopₛ ⟹ Pₛ
>
>     each loop assertion specified in the program implies the assertion computed for that state

**Approfondimento.**

- Uno *stato* qui è un nodo del grafo, un punto del programma, e Pₛ è l'asserzione calcolata per esso: la precondizione più debole rispetto a tutto ciò che segue. L'idea chiave è la proprietà che definisce le precondizioni più deboli: se Pₛ vale in s e il programma passa a s’, allora Pₛ’ vale in s’. Applicata all'indietro dalla postcondizione, dà un'asserzione per ogni nodo, come nella slide 21.
- Il calcolo si ferma agli invarianti di ciclo, che tagliano ogni ciclo, quindi termina sempre: fra i punti di taglio il grafo è aciclico (slide 9).
- Ciò che resta sono le condizioni di verifica. **Pre ⟹ P₀**: la precondizione implica ciò che serve al nodo iniziale ("true ==> true" nella slide 21). **Loopₛ ⟹ Pₛ** per ogni ciclo: l'invariante implica ciò che serve al test del ciclo. Nella slide 21 l'asserzione richiesta al test del ciclo è \`(j<6*i ⟹ i==2) ∧ (!(j<6*i) ⟹ j>5)\`, quindi l'implicazione a partire da \`i==2\` si divide nelle due condizioni mostrate lì.
- Il metodo è **corretto** (sound): se tutte le condizioni sono valide, il programma rispetta la sua specifica. Ma richiede al programmatore gli invarianti di ciclo, perché trovarli automaticamente è indecidibile in generale; gli strumenti possono dedurne di semplici, per esempio con l'interpretazione astratta (Lezione 7).

### Slide 23 · “Opposite” approach: forward instead of backwards

> - Instead of working backwards from the postcondition of the final state, you can work forward from the precondition in the initial state:
>
>   computing strongest postconditions instead of weakest preconditions
>
> This is very similar to symbolic execution of a program.
>
> - Whatever the approach, the bottlenecks in program verification remain…
>   1. pointers (maybe alias control to restrict pointers)
>   2. concurrency aka multi-threading

**Approfondimento.**

- La **postcondizione più forte** (strongest postcondition) di un'istruzione è la proprietà più precisa che vale dopo di essa, dato ciò che valeva prima. Calcolata in avanti dalla precondizione, descrive tutti gli stati in cui il programma può trovarsi in ogni punto; le condizioni di verifica richiedono allora che implichi gli invarianti e la postcondizione. Seguire il programma in avanti con una formula per tutti i possibili stati correnti è esattamente l'**esecuzione simbolica** (Lezione 25, slide 21-23). I VCGen vanno più spesso all'indietro, perché la precondizione più debole di un assegnamento è una semplice sostituzione, mentre la postcondizione più forte richiede un quantificatore esistenziale per il valore che la variabile aveva prima.
- *Puntatori*: con l'aliasing, un assegnamento ad \`a.f\` può cambiare anche \`b.f\` quando \`a\` e \`b\` si riferiscono allo stesso oggetto, quindi ogni assegnamento attraverso un riferimento deve tenere conto di tutti gli alias possibili (slide 12-14). Il controllo degli alias (Lezione 22) limita quali alias possono esistere, e semplifica il ragionamento.
- *Concorrenza*: altri thread possono interferire in qualunque punto (slide 15-16), e il numero di intercalamenti cresce in modo esponenziale con il numero di thread e di istruzioni.

## Lo stato dell'arte (pagine 24-25)

### Slide 24 · State-of-art in program verification

> - verification of Microsoft Hyper-V Hypervisor using the VCC program verifier for C [2009]
>   - the motivation to verify this is… security!
> - Info on VCC:
>   http://research.microsoft.com/en-us/projects/vcc/
> - Movie presentation on VCC
>   http://channel9.msdn.com/posts/Peli/Michal-Moskal-and-The-Verified-C-Compiler/

**Approfondimento.**

- **Hyper-V** è l'hypervisor di Microsoft: esegue macchine virtuali, e su di esso sono costruiti il cloud Azure e le funzioni di isolamento di Windows stesso. Il suo compito è isolare le macchine virtuali l'una dall'altra (Lezione 10, slide 24-26): un bug in esso può permettere al codice di una macchina virtuale di uscirne e leggere o controllare le altre, da cui la motivazione di sicurezza.
- **VCC** (Verifier for Concurrent C) fu sviluppato da Microsoft Research per l'Hypervisor Verification Project, parte del programma tedesco Verisoft XT, che annotò e verificò il nucleo di Hyper-V: decine di migliaia di righe di C concorrente di basso livello (la Lezione 3, slide 51, cita lo stesso progetto). VCC traduce il C annotato in Boogie, un linguaggio intermedio di verifica, che genera le condizioni di verifica e le passa al solver SMT Z3: l'architettura della slide 17.
- Entrambi i link sono vecchi: Microsoft Research ha spostato le sue pagine e Channel 9 è stato chiuso. Il codice sorgente di VCC è su GitHub (\`microsoft/vcc\`), archiviato nel 2021. Michał Moskal, nel video, era uno degli sviluppatori di VCC.
- Altre pietre miliari: il microkernel **seL4** (2009), dimostrato corretto in Isabelle/HOL fino al suo codice C; il compilatore C **CompCert** (slide 46); e codice crittografico verificato nel software di tutti i giorni, come la libreria HACL* del Project Everest, usata in Firefox e nel kernel Linux, e il codice aritmetico generato da Fiat-Crypto, usato in Chrome attraverso BoringSSL.

### Slide 25 · State-of-art in program verification

> - A prerequisite for any program verification: we need
>   - meaningful specifications to verify
>   - some convenient notation to write down such specifications, ie. a specification language

**Approfondimento.** La verifica dimostra che il codice rispetta la sua specifica, quindi non può essere migliore della specifica.

- *Specifiche significative*: una specifica sbagliata o incompleta produce la dimostrazione della proprietà sbagliata (Lezione 2, slide 25: le dimostrazioni sono utili, ma intrinsecamente incomplete). Per la sicurezza la parte difficile è spesso decidere che cosa specificare, perché "il sistema è sicuro" non è una formula. Alcune proprietà di sicurezza sono facili da enunciare: nessun errore a runtime, nessun buffer overflow, invarianti come "il saldo non è mai negativo". Altre non sono nemmeno proprietà di una singola esecuzione: la riservatezza come non interferenza confronta coppie di esecuzioni (Lezione 20).
- *Un linguaggio di specifica* fornisce la notazione, con un significato preciso che gli strumenti possono controllare: JML per Java (la prossima parte), ACSL per il C, i contratti di Dafny, o TLA+ per i progetti, che Amazon Web Services ha usato per trovare bug sottili nei progetti dei suoi sistemi distribuiti.

## JML (pagine 26-33)

La pagina 26 è un divisore di sezione: sotto il titolo "State-of-art in program verification" ripete due punti dell'indice, "Program Verification using Verification Condition Generators" in grigio e "JML - a specification language for Java" in nero, per segnare l'inizio della parte su JML.

### Slide 27 · JML

> - formal specification language for Java
>   - Properties can be specified in Design-By-Contract style, using pre/postconditions and invariants
>   - Not specifically designed for specifying security properties, but can be used for it
> - Various tools to check JML specification by eg
>   - runtime checking
>   - program verification

**Approfondimento.** Il **Java Modeling Language** (JML), avviato da Gary Leavens e colleghi alla Iowa State University alla fine degli anni '90, è il linguaggio di specifica standard per Java, condiviso da molti strumenti.

- *Design by contract*: classi e metodi portano contratti (slide 6), come nell'Eiffel di Bertrand Meyer, dove i contratti fanno parte del linguaggio. Java non ha contratti, quindi JML li aggiunge nei commenti (slide 28).
- *Non progettato per la sicurezza*: JML è un linguaggio generale per proprietà funzionali, ma molte proprietà di sicurezza si possono enunciare come tali: ipotesi sull'input, invarianti, l'assenza di eccezioni (slide 37).
- *Strumenti*. Il **runtime checking** compila la specifica in controlli eseguiti insieme al programma (il runtime assertion checker di OpenJML, e il più vecchio \`jmlc\`), utili durante il testing (Lezione 25, slide 5). La **verifica dei programmi** la dimostra per tutte le esecuzioni: ESC/Java2, OpenJML, KeY (slide 36). Altri strumenti generano test di unità che usano le specifiche come oracolo (JMLUnit).

### Slide 28 · to make JML easy to use

> - JML annotations are added as special Java comments, between \`/*@ .. @*/\` or after \`//@\`
> - JML specs can be in .java files, or in separate .jml files
> - Properties specified using Java syntax, extended with some operators
>
>   \`\\old( ), \\result, \\forall, \\exists, ==>\` , .. and some keywords
>
>   \`requires, ensures, invariant, ....\`

**Approfondimento.**

- *Commenti speciali*: un normale compilatore Java ignora i commenti, quindi il programma annotato compila e gira invariato; gli strumenti JML leggono i commenti il cui primo carattere è \`@\`. Le annotazioni SAL per il C usano un'idea simile (Lezione 25, slide 5).
- *File .jml separati* specificano codice il cui sorgente non si può o non si deve cambiare, come le classi della libreria Java: OpenJML include le specifiche di molte classi di \`java.lang\` e \`java.util\`.
- *Sintassi Java*: le specifiche sono espressioni booleane Java, quindi i programmatori non devono imparare una nuova notazione logica. Possono usare solo espressioni senza effetti collaterali (i metodi marcati \`pure\`), così il controllo di una specifica non può mai cambiare il comportamento del programma.
- *Operatori*:
  - \`\\old(e)\`: il valore di \`e\` nel pre-stato, quando il metodo è stato chiamato (usato nelle postcondizioni);
  - \`\\result\`: il valore restituito dal metodo;
  - \`\\forall\` e \`\\exists\`: quantificatori, per esempio \`(\\forall int i; 0 <= i && i < a.length; a[i] != null)\` (slide 35);
  - \`==>\`: implicazione logica (e \`<==>\`, equivalenza).
- *Parole chiave*: \`requires\` (precondizione), \`ensures\` (postcondizione) e \`invariant\` (invariante di classe), più altre come \`signals\` (slide 31), \`assignable\` (la frame condition della slide 10), \`pure\`, \`assert\` e \`loop_invariant\` (slide 35).

### Slide 29 · Example JML

\`\`\`java
public class ChipKnip{
  private int balance;
//@ invariant 0 <= balance && balance < 500;

//@ requires amount >= 0;
//@ ensures balance <=old(balance);
//@ signals (BankException) balance == \\old(balance);
  public debit(int amount) {
 if (amount > balance) {
         throw (new BankException("No way"));}
    balance = balance - amount;
}
\`\`\`

**Analisi del codice.**

- *La classe.* \`ChipKnip\` modella un borsellino elettronico: Chipknip era il borsellino elettronico sul chip delle carte bancarie olandesi (1995-2015), un'applicazione per smart card. Il campo \`balance\` contiene il denaro sulla carta.
- *Invariante*: \`0 <= balance && balance < 500\` deve valere in ogni stato visibile di ogni oggetto \`ChipKnip\`, cioè prima e dopo ogni chiamata di un metodo pubblico: il borsellino non può mai essere negativo né contenere 500 o più.
- *Contratto di \`debit\`*:
  - \`requires amount >= 0\`: chi chiama non deve chiedere di addebitare un importo negativo;
  - \`ensures balance <= \\old(balance)\`: dopo un ritorno normale, il saldo non è cresciuto;
  - \`signals (BankException) balance == \\old(balance)\`: se il metodo lancia una \`BankException\`, il saldo resta invariato.
- *Il metodo lo rispetta.* Se \`amount > balance\`, lancia l'eccezione prima di toccare \`balance\`. Altrimenti \`0 <= amount <= balance\`, quindi il nuovo saldo \`balance - amount\` sta fra 0 e il vecchio saldo: la postcondizione e l'invariante valgono.
- *Perché la precondizione conta per la sicurezza.* Senza \`requires amount >= 0\`, \`debit(-100)\` *aggiungerebbe* 100 al borsellino, e potrebbe persino spingere il saldo oltre il limite dell'invariante: il classico bug dell'importo negativo, un fallimento della validazione dell'input (Lezione 5). Con la precondizione, il verificatore controlla che nessun chiamante possa passare un importo negativo; l'alternativa è far rifiutare a \`debit\` gli importi negativi.
- *Una postcondizione debole.* \`balance <= \\old(balance)\` è soddisfatta anche da un metodo che non fa nulla, o che addebita troppo. Il contratto preciso è \`ensures balance == \\old(balance) - amount;\`: una specifica può essere corretta e dire comunque meno di quanto si vorrebbe (slide 25).
- *Sviste sulla slide*:
  - a \`<=old(balance)\` manca il backslash: JML scrive \`\\old(balance)\`, come nella riga successiva;
  - \`debit\` non ha un tipo di ritorno (si intende \`public void debit(int amount)\`);
  - se \`BankException\` è un'eccezione checked, \`debit\` deve dichiarare \`throws BankException\`, che la slide 31 aggiunge;
  - sulla slide il segno meno in \`balance - amount\` è un trattino lungo, che non compilerebbe; in Java vero è il \`-\` ASCII.

### Slide 30 · JML basics

> - preconditions \`requires\`
> - postconditions \`ensures\`
> - exceptional postconditions \`signals\`
> - (object) invariants \`invariant\`
>   - must be established by constructors
>   - must be preserved by methods
>     - i.e. assuming invariant holds in pre-state, it must hold in the post-state

**Approfondimento.**

- \`requires\` è l'obbligo di chi chiama e l'ipotesi del metodo; \`ensures\` è l'obbligo del metodo dopo un ritorno normale; \`signals\` il suo obbligo dopo un ritorno eccezionale (slide 31); \`invariant\` una proprietà di ogni oggetto della classe.
- Un invariante d'oggetto deve essere **stabilito** da ogni costruttore, perché deve valere appena l'oggetto è disponibile, e **conservato** da ogni metodo: se vale quando il metodo viene chiamato, vale di nuovo quando il metodo ritorna, normalmente o con un'eccezione. Dentro un metodo l'invariante può essere violato temporaneamente, a metà di un aggiornamento. È il momento pericoloso per le callback (slide 14; Lezione 17): se il metodo chiama codice esterno mentre il suo invariante è violato, il codice chiamato può vedere, o sfruttare, un oggetto incoerente.
- Gli invarianti sono un modo naturale di enunciare proprietà di sicurezza dei dati: il saldo è entro i suoi limiti, il numero di tentativi di PIN sbagliati è al massimo 3, un campo password non è mai \`null\`.

### Slide 31 · Exceptional postconditions: signals

\`\`\`java
//@ requires ….
//@ ensures)…
 //@ signals (BankException) balance == \\old(balance);
  public debit(int amount) throws BankException {
 if (amount > balance) {
         throw (new BankException("No way"));}
    balance = balance - amount;
}
\`\`\`

> But ignored this for the exercise. There you can always prove that no exceptions can be thrown.
>
> JML convention: a method may only throw exceptions that are explicitly listed in the throws clause. (Java allows implicit Runtime- exceptions, eg Nullpointer- and ArrayIndexOutofBound; JML does not!)

**Analisi del codice.**

- La clausola \`signals\` si applica quando il metodo termina lanciando una \`BankException\` (o una sua sottoclasse): allora \`balance == \\old(balance)\`, il borsellino resta invariato. La clausola \`ensures\` si applica solo alla terminazione normale. Insieme coprono entrambi gli esiti, e qui dicono che un addebito fallito non lascia traccia: i dati restano coerenti quando si verifica un errore (slide 37).
- L'intestazione ora dichiara \`throws BankException\`.
- *Sviste*: le prime due righe stanno per le clausole della slide 29 (\`….\` indica ciò che è omesso), e \`//@ ensures)…\` ha una parentesi di troppo; \`debit\` non ha ancora un tipo di ritorno, e sulla slide il segno meno è di nuovo un trattino lungo.

**Approfondimento.**

- L'esercizio è l'esercitazione pratica del corso originale: lì si può dimostrare che ogni metodo non lancia eccezioni, quindi non servono clausole \`signals\` ("ignored" sta per "ignore").
- *La convenzione di JML*: Java permette a qualunque metodo di lanciare eccezioni unchecked (sottoclassi di \`RuntimeException\`, come \`NullPointerException\` e \`ArrayIndexOutOfBoundsException\`, che la slide abbrevia in "Nullpointer-" e "ArrayIndexOutofBound") senza dichiararle. JML no: per impostazione predefinita un metodo può lanciare solo le eccezioni elencate nella sua clausola \`throws\` (la clausola \`signals_only\` predefinita). Quindi un verificatore deve dimostrare che non può verificarsi nessun'altra eccezione, cioè l'assenza di eccezioni a runtime della slide 5: verificare anche un metodo semplice fa emergere ogni possibile dereferenziazione di null e ogni accesso fuori dai limiti che contiene.

### Slide 32 · non_null

> - Lots of invariants and preconditions are about reference not being null, e.g.
>   \`int[] a; //@ invariant a != null;\`
> - Therefore there is a shorthand
>   \`/*@ non_null @*/ int[] a;\`
> - But, as most references are non-null, some JML tools adopt this as default, so that only *nullable* fields, arguments and return types need to be annotated, e.g.
>   \`/*@ nullable @*/ int[] b;\`
> - we can adopt JSR308 Java tags for this
>   \`@Nullable int[] b;\`

**Approfondimento.**

- Le dereferenziazioni di null sono fra gli errori più comuni nei programmi Java. Tony Hoare, che introdusse i riferimenti null in ALGOL W nel 1965, li chiamò il suo "billion-dollar mistake" (2009).
- \`/*@ non_null @*/\` è un'abbreviazione per un invariante (su un campo) o una precondizione (su un parametro) che dice che il riferimento non è \`null\`; su un metodo, è la postcondizione che il metodo non restituisce mai \`null\`.
- *Non-null per impostazione predefinita*: gli studi sul codice Java reale hanno trovato che la maggior parte delle dichiarazioni di riferimenti è pensata come non nulla, quindi annotare solo le eccezioni con \`nullable\` è meno lavoro, e più sicuro, perché un'annotazione dimenticata sbaglia dalla parte del rigore. Il JML attuale adotta questa impostazione predefinita, e così i linguaggi moderni: Kotlin e Swift distinguono \`String\` da \`String?\`, e C# 8 (2019) ha aggiunto i nullable reference type.
- *JSR 308* (Java 8, 2014) permette annotazioni su qualunque uso di un tipo, come \`@Nullable int[] b;\` o \`List<@NonNull String>\`. Il Nullness Checker del Checker Framework le usa per dimostrare in compilazione che non può verificarsi alcuna \`NullPointerException\`: un sistema di tipi (Lezione 19, parte 2) invece di una verifica completa.

### Slide 33 · Defaults and conjoining specs

> - Default pre- and postconditions

\`\`\`java
//@ requires true;
//@ ensures true;
\`\`\`

> can be omitted

\`\`\`java
//@ requires P
//@ requires Q
\`\`\`

> means the same as

\`\`\`java
//@ requires P && Q;
\`\`\`

**Analisi del codice.**

- \`requires true\` (nessuna ipotesi) ed \`ensures true\` (nessuna promessa sul risultato) sono ciò che ha un metodo senza specifica, quindi si possono omettere. Anche così il metodo non è libero da obblighi: deve conservare gli invarianti e lanciare solo le eccezioni che dichiara (slide 31).
- Più clausole dello stesso tipo si combinano in congiunzione: due clausole \`requires\` significano che devono valere entrambe le condizioni. (Alle prime due righe manca il \`;\` finale.)

## Usare JML (pagine 34-37)

### Slide 34 · What can you do with this?

> - documentation/specification
>   - explicitly record detailed design decisions and document assumptions (and hence obligations!)
>   - precise, unambiguous documentation
>     - parsed and type checked
> - use tools for
>   - runtime assertion checking
>     - e.g. when testing code
>   - compile time program analysis
>     - up to full formal program verification

**Approfondimento.**

- *Documentazione*: un contratto JML non può essere vago ("restituisce un numero positivo" diventa \`ensures \\result > 0;\`), e gli strumenti lo analizzano e ne controllano i tipi, quindi non può allontanarsi dal codice con la facilità di un commento normale: quando il codice cambia, il controllo rivela i contratti che non valgono più. Scrivere un'**ipotesi** rende esplicito anche l'**obbligo** corrispondente: la precondizione di un metodo è un obbligo per ogni chiamante.
- Il *runtime assertion checking* esegue le specifiche insieme al programma durante il testing (Lezione 24, slide 6-7; Lezione 25, slide 5): ogni test controlla allora l'intera specifica, non solo gli output a cui ha pensato il suo autore.
- L'*analisi in fase di compilazione* va dal controllo leggero (ESC/Java cerca errori probabili, e per progetto non è né corretto né completo) alla verifica completa, con dimostrazioni per ogni esecuzione (KeY).

### Slide 35 · assert and loop_invariant

> *Inside* method bodies, JML allows
>
> - assertions

\`\`\`java
/*@ assert (\\forall int i; 0<= i && i< a.length;
                     a[i] != null );
@*/
\`\`\`

> - loop invariants

\`\`\`java
  /*@ loop_invariant 0<= n && n < a.length &
              (\\forall int i; 0<= i & i < n;
                     a[i] != null );
@*/
\`\`\`

Il "23" in basso a destra della slide è un numero di pagina rimasto da una versione più vecchia del mazzo.

**Analisi del codice.**

- *Asserzione*: in quel punto ogni elemento di \`a\` è non nullo. Il \`\\forall\` di JML ha tre parti separate da punti e virgola: la variabile legata (\`int i\`), il suo intervallo (\`0 <= i && i < a.length\`) e la proprietà (\`a[i] != null\`).
- *Invariante di ciclo*, per un ciclo che controlla o riempie l'array con il contatore \`n\`: \`n\` è entro i limiti, e tutti gli elementi prima della posizione \`n\` sono non nulli. Quando il ciclo ha percorso l'intero array, dà l'asserzione di sopra.
- *Una svista sottile*: un invariante di ciclo deve valere a ogni valutazione del test del ciclo, compresa l'ultima, quando il ciclo termina. Nel ciclo usuale \`for (n = 0; n < a.length; n++)\` il contatore è allora uguale ad \`a.length\`, quindi l'invariante deve dire \`n <= a.length\`; con \`n < a.length\` il verificatore segnalerebbe che l'invariante non si conserva (e per un array vuoto non varrebbe nemmeno all'inizio). Scrivere gli invarianti in modo esattamente giusto fa parte del lavoro.
- Il \`&\` singolo è l'operatore "and" di Java senza cortocircuito; sui booleani qui significa lo stesso di \`&&\`, perché nessuno dei due lati può lanciare un'eccezione o ha effetti collaterali.

### Slide 36 · assert and loop_invariant

> - Program verification tools, such as ESC/Java2 (or KeY, Krakatoa, ...) can do program verification of JML-annotated Java code
>   - there is a limit to what fully automated tools, such as ESC/Java2, can verify
>   - eg. they will not be able to prove Fermat's Last theorem
> - So far, only really feasible for small programs
>   - incl. realistic Java Card smart card applications
>
> In addition to doing the verification, which is a lot of work, a bottleneck is expressing the security property you want to verify

**Approfondimento.**

- Gli strumenti:
  - **ESC/Java2** continua ESC/Java ("Extended Static Checking for Java", Compaq Systems Research Center, 2002). È completamente automatico e controlla il codice annotato in JML con un dimostratore di teoremi, soprattutto per gli errori a runtime e i contratti semplici. Il suo successore è **OpenJML**, che usa solver SMT moderni.
  - **KeY** (Karlsruhe, Darmstadt e Chalmers) punta alla piena correttezza funzionale, con dimostrazioni automatiche e interattive. Nel 2015, mentre cercavano di verificare con KeY l'algoritmo di ordinamento di OpenJDK (TimSort, usato da \`Collections.sort\`), dei ricercatori trovarono un bug che lo faceva andare in crash su certi input, e mostrarono che una correzione precedente dello stesso bug non funzionava: un errore in codice eseguito miliardi di volte ogni giorno.
  - **Krakatoa** traduce programmi Java annotati in un linguaggio simile a JML nella piattaforma Why, che passa le condizioni di verifica a diversi dimostratori.
- *Limiti dell'automazione*: i dimostratori gestiscono bene l'aritmetica e la logica semplici della maggior parte delle condizioni di verifica, ma non la matematica profonda. L'ultimo teorema di Fermat (nessun intero positivo soddisfa \`aⁿ + bⁿ = cⁿ\` per \`n > 2\`) resistette ai matematici per più di 350 anni, fino alla dimostrazione di Andrew Wiles (1994); un programma la cui correttezza dipendesse da esso sarebbe fuori dalla portata di qualunque strumento automatico.
- *Programmi piccoli*: all'epoca, la verifica era praticabile per programmi piccoli come le applet Java Card, che sono piccole, critiche per la sicurezza, e girano su milioni di carte. Nel 2007 Gemalto ottenne un certificato Common Criteria per una piattaforma Java Card il cui progetto era stato modellato e dimostrato in Coq, al livello di garanzia più alto (EAL7) per quella parte della valutazione. Da allora i sistemi verificati sono cresciuti (slide 24), ma la verifica completa è ancora costosa e riservata ai componenti critici.
- *Il collo di bottiglia* ripete la slide 25: scrivere la proprietà di sicurezza è spesso più difficile che dimostrarla.

### Slide 37 · JML for security

> JML can be used to specify for instance
>
> 1. which - if any - exceptions can be thrown incorrectly/not handling errors common source of security problems
> 2. security-critical invariants to be preserved even when exceptions occur
> 3. assumptions on input the application relies on
> 4. any property expressible by security automaton
>
> Simply trying to verify that a program throws no exceptions - or just no Nullpointer-exceptions - will expose many (implicit) invariants and assumptions on input

**Approfondimento.** Quattro tipi di proprietà di sicurezza che JML può enunciare:

1. **Eccezioni.** Le eccezioni lanciate quando non dovrebbero, o non gestite, sono una fonte comune di problemi di sicurezza: un'eccezione non gestita può fermare un server (denial of service) o far trapelare dettagli interni in un messaggio di errore (Lezione 24, slide 10), e un controllo di sicurezza la cui eccezione viene catturata e ignorata fallisce in modo aperto (fail open; Lezione 10, slide 38). Le clausole \`signals\` e il divieto di eccezioni non dichiarate (slide 31) rendono esplicito ogni percorso eccezionale.
2. **Invarianti anche quando si verificano eccezioni.** Un attaccante che riesce a far fallire un'operazione a metà può lasciare i dati incoerenti: denaro addebitato ma non accreditato, un contatore dei tentativi di PIN sbagliati non incrementato. L'invariante deve valere anche nelle uscite eccezionali, come la clausola \`signals\` della slide 31 garantisce per il borsellino.
3. **Ipotesi sull'input**, scritte come precondizioni: \`requires amount >= 0\` (slide 29) è la validazione dell'input scritta come specifica, e il verificatore controlla che ogni chiamante la rispetti, o indica i chiamanti che passano input non validato (Lezione 5).
4. Gli **automi di sicurezza** (security automata, Fred Schneider, 2000) descrivono politiche su sequenze di eventi come una macchina a stati finiti che rifiuta le sequenze cattive: per esempio "nessun invio in rete dopo che è stato letto un file", o, su una smart card, "un addebito è permesso solo dopo un controllo del PIN riuscito, e la carta si blocca dopo tre tentativi sbagliati". In JML un automa di questo tipo diventa un campo (spesso un campo *ghost*, che esiste solo nella specifica) che contiene lo stato corrente, precondizioni che permettono ogni operazione solo negli stati giusti, e postcondizioni che aggiornano lo stato.

L'ultima frase è la lezione pratica: anche solo provare a dimostrare che un programma non lancia eccezioni costringe il programmatore a scrivere gli invarianti e le ipotesi sull'input su cui il codice fa tacitamente affidamento, e ognuno di essi è un punto in cui un controllo potrebbe mancare.

## Verificare i verificatori (pagine 38-41)

La pagina 38 è un divisore di sezione: di nuovo l'indice della slide 2 ("Program Verification using Verification Condition Generators", "JML - a specification language for Java", "Verifying the verifiers"), con i primi due punti in grigio e "Verifying the verifiers" in nero.

### Slide 39 · Verifying the verifiers?

> - (How) can we know that a verification condition generator - or any other verification tool - is correct?
> - More generally, how can we know that any program analysis tool is correct ?
>
> E.g.
>
> - a type checker
> - program optimisations performed by a compiler
> - a whole compiler

**Approfondimento.** Un verificatore è un programma, e può avere bug. Se è **non corretto** (unsound) può rispondere "OK" per un programma sbagliato, e la dimostrazione dà solo una falsa fiducia. Lo stesso vale per ogni strumento su cui si regge un argomento di sicurezza: fanno tutti parte della trusted computing base (Lezione 1, slide 59; Lezione 19, slide 26).

- **Un type checker**: un bug nel bytecode verifier di Java, o un difetto nel sistema di tipi stesso, rende possibile la type confusion, e con essa la fuga dalla sandbox (Lezione 19, slide 26-28).
- **Le ottimizzazioni del compilatore** possono eliminare un controllo che considerano inutile. Nel 2009 un driver del kernel Linux (\`tun\`) dereferenziava un puntatore prima di controllare che non fosse \`NULL\`; GCC concluse che il puntatore non poteva essere \`NULL\` e cancellò il controllo, rendendo il bug sfruttabile per una escalation dei privilegi (CVE-2009-1897). Da allora il kernel viene compilato con \`-fno-delete-null-pointer-checks\`. Allo stesso modo, un compilatore può cancellare il \`memset\` che azzera una password in memoria prima che il buffer venga liberato, perché il buffer non viene più letto (dead-store elimination, CWE-14).
- **Un intero compilatore**: se il compilatore è sbagliato, una dimostrazione sul codice sorgente non dice nulla sul codice che gira davvero. "Reflections on Trusting Trust" di Ken Thompson (Lezione 2, slide 7-9) mostra il caso estremo: un compilatore che inserisce di proposito una backdoor e la nasconde all'ispezione del proprio sorgente.

### Slide 40 · Basis for such verification?

> - How do we define what it means for a program verification tool to be correct?
> - With respect to what can we define correctness?
> - Ultimately, the basis for this is a formal semantics of the programming language,
>   - i.e. some model that describes the meaning of programs, by giving the meaning of all programming language constructs
> - The broader research field of formal methods studies techniques to produce such models and verify properties of them - using tools (e.g. theorem provers)

**Approfondimento.** Per dimostrare corretto uno strumento, bisogna definire con precisione "corretto", e la definizione viene dalla **semantica formale** del linguaggio:

- un **verificatore** è corretto se, ogni volta che risponde "OK", ogni esecuzione permessa dalla semantica soddisfa la specifica;
- un **type checker** è corretto se ogni programma che accetta gira, secondo la semantica, senza errori di tipo (Lezione 19, slide 30);
- un **compilatore** è corretto se il programma compilato si comporta, secondo la semantica del linguaggio di destinazione, come il programma sorgente secondo la semantica del linguaggio sorgente (slide 46).

Dimostrazioni del genere sono lunghe e piene di casi, quindi si fanno in un **dimostratore di teoremi** che controlla ogni passo (slide 42-43). Anche la semantica stessa va convalidata rispetto alla realtà: una semantica eseguibile si può far girare su programmi di prova e confrontarne i risultati con quelli di un'implementazione reale, come si è fatto per la semantica formale di Java Card di Gilles Barthe e altri (2001), controllata rispetto all'implementazione di riferimento di Sun.

### Slide 41 · Example approach in Mobius project

> - certified program verification (and PCC) for sequential Java
> - basis for everything
>   - formal operational semantics in Coq: Bicolano
> - certified executable checkers
>   - for *specific* safety properties
>     - eg. an information flow analysis
> - certified Verification Condition Generator (VCGen)
>   - for *more general* properties expressible in JML

**Figura.** Il logo del progetto Mobius, a destra della slide (non riprodotto).

**Approfondimento.**

- **MOBIUS** ("Mobility, Ubiquity and Security", 2005-2009) fu un progetto di ricerca europeo (Sesto programma quadro) coordinato dall'INRIA, con Gilles Barthe come coordinatore, sulla sicurezza delle applicazioni Java scaricate sui telefoni cellulari (Java ME, il profilo MIDP).
- Il **proof-carrying code** (PCC, George Necula e Peter Lee, 1996): il produttore distribuisce il codice insieme a una dimostrazione, un *certificato*, che soddisfa la politica di sicurezza del consumatore; il consumatore, per esempio un telefono, deve solo *controllare* la dimostrazione, il che è molto più facile che trovarla e richiede solo un piccolo checker fidato. La fiducia si basa allora sulla dimostrazione, non su chi ha firmato il codice. Il bytecode verifier di Java è un caso semplice di questa idea: da Java 6, i file class portano informazioni di tipo per ogni destinazione di salto (gli stack map frame), e il verificatore si limita a controllarle.
- **Certificato** (certified) significa che gli strumenti stessi sono dimostrati corretti in Coq, rispetto alla semantica formale della JVM, **Bicolano** (David Pichardie e altri), e che dalle dimostrazioni si estraggono checker eseguibili (slide 42). Ne furono costruiti di due tipi:
  - checker per proprietà *specifiche*, completamente automatici, come un type checker per il flusso dell'informazione nel bytecode (Barthe, Pichardie e Rezk), che impone la non interferenza (Lezione 20);
  - un generatore di condizioni di verifica per qualunque proprietà si possa scrivere in JML, che in cambio richiede dimostrazioni.

## Semantica formale in Coq (pagine 42-46)

### Slide 42 · The Coq theorem prover

> - Coq is a mechanical proof assistant based on higher order type theory
> - This type theory allows
>   - definition of mathematical objects & concepts
>   - formulation and proving of associated theories
>   - computations on the mathematical objects
>     - ie it includes a functional program language
> - Coq characteristics
>   - \\+ Very expressive
>   - \\+ Small TCB: completed proofs can be represented as proof objects that can be checked by small proof checker
>   - \\- Little automation
>     - \\- esp. compared to fast SAT solvers

**Approfondimento.**

- **Coq**, sviluppato all'INRIA dagli anni '80, è un *proof assistant*: l'utente scrive definizioni e teoremi e costruisce le dimostrazioni in modo interattivo, con comandi chiamati tattiche, mentre Coq controlla ogni passo. Nel 2025 ha preso il nome di **Rocq Prover** (versione 9.0).
- La sua logica, il *Calculus of Inductive Constructions*, è una teoria dei tipi di ordine superiore in cui le proposizioni sono tipi e le dimostrazioni sono programmi (la corrispondenza di Curry-Howard). Da qui i tre usi della slide: definire oggetti matematici (numeri, liste, gli stati di una macchina virtuale), dimostrare teoremi su di essi, e calcolare con essi, perché le definizioni sono programmi in un linguaggio funzionale che si possono eseguire, o *estrarre* in OCaml o Haskell. È così che un checker dimostrato corretto in Coq diventa un programma reale (slide 41).
- **TCB piccola**: comunque si trovi una dimostrazione, con tattiche e automazione, il risultato è un termine di prova che un piccolo kernel ricontrolla. Bisogna fidarsi solo di quel kernel, non del grande sistema che lo circonda (il *criterio di de Bruijn*).
- **Poca automazione**: i solver SAT e SMT (slide 17; Lezione 25, slide 21-22) rispondono automaticamente, ma solo per frammenti decidibili della logica. In Coq è l'utente a guidare la dimostrazione, il che è laborioso ma va molto più lontano.
- Fra i risultati più noti di Coq ci sono le dimostrazioni formali del teorema dei quattro colori (Georges Gonthier, 2005) e del teorema di Feit-Thompson (2012), e il compilatore C verificato CompCert (slide 46). Altri proof assistant usati per la verifica sono Isabelle/HOL (per seL4) e Lean.

### Slide 43 · The Coq theorem prover

> Basis for everything: a formal language semantics of Java
>
> - operational semantics for Java bytecode,
>
> which formalises

![Lezione 26, pagina 43](L26_p43.webp "25% 457x553")

> in theorem prover Coq

**Figura.** Fra "which formalises" e "in theorem prover Coq" la slide mostra la copertina del libro *The Java Virtual Machine Specification*, Second Edition, di Tim Lindholm e Frank Yellin (The Java Series, Java 2 Platform): la definizione ufficiale della JVM, scritta in inglese, che Bicolano trasforma in definizioni Coq. La copertina mostra un'auto viola con il motore scoperto e la didascalia "… from the Source", con i loghi di Sun e di Java.

**Approfondimento.**

- La **specifica della JVM** definisce il formato dei file class, le istruzioni del bytecode e il bytecode verifier in prosa e pseudocodice. Come ogni testo informale può essere ambigua o incompleta, e gli studi formali della JVM vi hanno trovato problemi reali, in particolare nelle regole di verifica delle istruzioni per le subroutine \`jsr\` e \`ret\`, che i file class recenti non possono più usare.
- Formalizzare il **bytecode**, invece del sorgente Java, ha due vantaggi: è ciò che gira davvero, quindi le dimostrazioni su di esso non sono minate dal compilatore (slide 39), e le sue istruzioni sono meno numerose e più semplici dei costrutti del linguaggio sorgente. Si adatta anche al proof-carrying code, in cui il consumatore riceve bytecode (slide 41).
- *Semantica operazionale*: il significato di ogni istruzione è una transizione da uno stato della macchina al successivo; lo stato è descritto nella prossima slide.

### Slide 44 · Bicolano Java semantics: the JVM state

> - JVM state can be formalised as
>   \`(h, (m,pc,os,l), cs)\`
>   - heap \`h\`
>   - current stack frame \`(m,pc,os,l)\` consisting of
>     - method name \`m\`
>     - program counter \`pc\`
>     - operand stack \`os\`
>     - local variables \`l\`
>   - call stack \`cs\`
>     - list of stack frames
> - special JVM states needed for exceptional states
>   \`((h, (m,pc,exp,l),cs)\`
>
> where \`exp\` is location of exception object (on the heap)

**Approfondimento.** Lo stato della JVM è una tupla:

- \`h\`, lo **heap**: tutti gli oggetti e gli array, ciascuno con la sua classe e i valori dei suoi campi;
- lo **stack frame corrente** \`(m,pc,os,l)\`: il metodo in esecuzione \`m\`; il **program counter** \`pc\`, la posizione della prossima istruzione bytecode in \`m\`; l'**operand stack** \`os\`, da cui le istruzioni bytecode prendono i loro operandi e su cui lasciano i loro risultati (la JVM è una macchina a stack: \`iadd\` toglie due interi e mette la loro somma); e le **variabili locali** \`l\`, i parametri e le variabili locali di \`m\`, numerati;
- \`cs\`, il **call stack**: i frame dei metodi che hanno chiamato \`m\` e che aspettano che ritorni.

Ogni istruzione è allora una regola che collega uno stato al successivo. Per esempio, \`iadd\` a \`pc\` con un operand stack \`v2 :: v1 :: rest\` porta a \`pc + 1\` con lo stack \`(v1 + v2) :: rest\`, tutto il resto invariato, con l'addizione a 32 bit. In uno **stato eccezionale** l'operand stack è sostituito da \`exp\`, la posizione sullo heap dell'oggetto eccezione che viene lanciato; la semantica cerca allora un gestore nel metodo corrente e, se non ce n'è, toglie il frame e prosegue nel chiamante. (La seconda tupla della slide ha una parentesi aperta di troppo.)

### Slide 45 · Verifying a type checker

> Operational semantics can be defined in two styles:
>
> 1. defensive
>    - VM state includes all type information, and execution performs all type checks, at run time
> 2. normal
>    - VM trusts the code to be well-typed, and only does the minimum runtime checks requires for non-nullness, array bounds and downcasts
>
> Having both allows a proof of soundness of bytecode verification
>
> prove that all programs that pass the bcv execute the same on both VMs

**Approfondimento.** La tecnica della Lezione 19, slide 30, applicata alla JVM:

- Una macchina virtuale **difensiva** tiene il tipo di ogni valore a tempo di esecuzione e lo controlla prima di ogni istruzione: \`iadd\` controlla che i suoi due operandi siano interi, \`getfield\` che il riferimento punti a un oggetto della classe giusta. Non interpreta mai male i dati, ma è lenta.
- La macchina virtuale **normale** si fida del codice: presume che i valori abbiano i tipi giusti ed esegue solo i controlli che non si possono fare in anticipo, quelli richiesti per la non nullità, i limiti degli array e i downcast (che lanciano \`NullPointerException\`, \`ArrayIndexOutOfBoundsException\` e \`ClassCastException\`). Le JVM reali funzionano così.
- Il **bytecode verifier** (bcv) controlla i tipi una volta sola, quando una classe viene caricata. La dimostrazione della sua **correttezza** (soundness) mostra che ogni programma che accetta gira allo stesso modo su entrambe le macchine: i controlli difensivi non fallirebbero mai, quindi ometterli è sicuro. Se la dimostrazione fallisse, esisterebbe un programma che il verificatore accetta e su cui la VM normale confonde i tipi, che è esattamente il tipo di attacco della Lezione 19, slide 27-28. Per Java Card, Barthe e altri definirono macchine di questo tipo in Coq e ne dimostrarono la corrispondenza (2001-2002); chiamarono la macchina normale "offensiva" (offensive).

### Slide 46 · Verifying a compiler

> By defining two formal operational semantics
>
> 1. for source code
> 2. for byte code (or machine code)
>
> one can formally verify the correctness of a compiler C, by proving the following diagram commutes:

![Lezione 26, pagina 46](L26_p46.webp "50% 1213x375")

**Figura.** Due frecce orizzontali. In alto, in blu (il colore di "for source code"), una freccia con l'etichetta *M* va da *S*₀ a *S*ₙ: il programma sorgente *M* va da uno stato iniziale a uno finale secondo la semantica del sorgente. In basso, in verde (il colore di "for byte code"), una freccia con l'etichetta *C(M)* va da *S*₀ a *S*ₙ: il programma compilato gira secondo la semantica del bytecode. I lati verticali del quadrato, un "~" fra i due *S*₀ e uno fra i due *S*ₙ, sono nel PDF ma stampati in bianco, quindi non sono visibili.

**Approfondimento.** Il diagramma **commuta** se i due modi di percorrerlo concordano: partendo da stati iniziali corrispondenti (*S*₀ ~ *S*₀), eseguire *M* con la semantica del sorgente ed eseguire *C(M)* con la semantica del bytecode porta a stati finali corrispondenti (*S*ₙ ~ *S*ₙ). La relazione ~ dice quando uno stato del sorgente e uno stato del bytecode rappresentano la stessa situazione: gli stessi valori delle variabili, gli stessi oggetti sullo heap. Dimostrarlo per ogni programma *M* dimostra che il compilatore è corretto: preserva il significato di ogni programma.

- Il compilatore verificato più noto è **CompCert** (Xavier Leroy e altri, dal 2005), un compilatore C dimostrato corretto in Coq proprio con un teorema di questo tipo, dal C fino all'assembly di diversi processori (PowerPC, ARM, RISC-V, x86). Quando si usarono generatori casuali di programmi per testare i compilatori C (Csmith, 2011), si trovarono centinaia di bug in GCC e LLVM, ma nessuno nelle parti verificate di CompCert.
- Un compilatore verificato risponde a una parte della domanda della slide 39: le proprietà dimostrate sul codice sorgente valgono anche per il codice che gira. Non risponde del tutto all'attacco di Ken Thompson, perché l'eseguibile del compilatore stesso deve comunque venire da una build fidata; un controllo indipendente è il *diverse double-compiling* di David Wheeler (Lezione 2, slide 8).
`;export{e as default};