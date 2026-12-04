var e=`La Lezione 23 è dedicata al **sandboxing**: limitare a tempo di esecuzione ciò che ogni parte di un sistema può fare, così che un difetto o un pezzo di codice malevolo in una parte non possa danneggiare il resto. Parte dalla **compartimentazione** e dal principio del privilegio minimo (Lezione 10) e mostra perché il **controllo degli accessi classico del sistema operativo** non basta: la sua TCB è enorme, le sue politiche sono complesse, e non può controllare nulla *dentro* un processo. Mostra poi come i **linguaggi di programmazione safe** come Java e .NET isolano i componenti *all'interno* di un processo, con il **controllo degli accessi basato sul codice** (domini di protezione, permessi e politiche) applicato dallo **stack walking**, detto anche stack inspection, e dai suoi due modificatori, enable permission e disable permission; una trappola TOCTOU chiude questa parte. Per i linguaggi unsafe come C presenta il **sandboxing basato sull'hardware**: enclave sicure, Intel SGX e la protezione della memoria execution-aware, che può tenere fuori dalla TCB persino il sistema operativo. Si chiude con tre modelli di attaccante e un riepilogo. Il PDF non ha un frontespizio, e i numeri stampati sulle slide (da 2 a 60) sono quelli di un mazzo originale più lungo, quindi qui, come nelle altre lezioni, le slide sono numerate secondo la pagina del PDF. Le slide sono 50.

## Compartimentazione (pagine 1-5)

### Slide 1 · Overview

> 1. Compartmentalisation
> 2. Classic OS access control
>    - compartmentalisation *between* processes
> 3. Language-level access control
>    - compartmentalisation *within* a process
>    - by sandboxing support in safe programming languages
>      - notably Java and .NET
> 4. Hardware-based sandboxing
>    - compartmentalisation *within* a process, also for unsafe languages

**Approfondimento.** Le quattro parti applicano un'unica idea: dividere un sistema in compartimenti e dare a ciascuno solo i diritti di cui ha bisogno. Da una parte all'altra cambiano *chi fa rispettare i confini* e *quanto sono fini*.

- *Controllo degli accessi classico del sistema operativo* (slide 6-13): il sistema operativo separa i **processi**, ognuno con la propria memoria e i diritti di un utente, quindi i compartimenti sono programmi interi.
- *Controllo degli accessi a livello di linguaggio* (slide 14-43): in un linguaggio **safe**, con memory safety e type safety (Lezione 19), la macchina virtuale può separare anche componenti che girano nello **stesso** processo, per esempio una libreria fidata e un plugin scaricato da Internet.
- *Sandboxing basato sull'hardware* (slide 44-47): è il processore stesso a isolare un pezzo di codice e i suoi dati. Questo funziona anche per i linguaggi **unsafe** come C e C++, dove il linguaggio non può aiutare, perché la protezione non dipende dal buon comportamento del resto del programma.

La slide 48 confronta gli attaccanti da cui protegge ciascun meccanismo, e le slide 49-50 riassumono. La Lezione 1, slide 58 e 63, aveva elencato il sandboxing e il controllo degli accessi basato sul codice fra le contromisure della sicurezza basata sul linguaggio: è in questa lezione che vengono trattati.

### Slide 2 · Compartmentalisation examples

> Compartmentalisation can be applied on many levels
>
> - In an organisation
>   - eg terrorist cells in Al Qaida or extreme animal rights group
> - In an IT system
>   - eg different machines for different tasks
> - On a single computer, eg
>   - different processes for different tasks
>   - different user accounts for different task
>   - partition your hard disk & install 2 OSs
>   - use virtual machines to isolate tasks
> - Inside a program
>   - different ‘modules’ with different tasks

**Approfondimento.** La stessa idea a ogni scala. La Lezione 10, slide 20-27, l'aveva presentata come principio di progettazione, con l'analogia dei compartimenti stagni di una nave.

- *Organizzazioni*: i gruppi clandestini sono organizzati in **cellule** i cui membri conoscono solo quelli della propria cellula, così un membro che viene catturato, o che diventa un informatore, può esporre una cellula e non l'intera rete. Le aziende applicano la stessa idea con il *need to know* e la separazione dei compiti.
- *Sistemi informatici*: il web server su una macchina e il database degli stipendi su un'altra (l'esempio della Lezione 10, slide 22), così un attaccante che prende il controllo del web server deve ancora entrare in una seconda macchina.
- *Un singolo computer*: processi separati e account utente separati si affidano al sistema operativo, che la Lezione 10, slide 22, definisce un cattivo strumento di compartimentazione. Due sistemi operativi su due partizioni girano uno alla volta, anche se ciascuno può leggere il disco dell'altro, a meno che non sia cifrato. Le macchine virtuali (Lezione 10, slide 24-26) sono separate da un hypervisor, il cui codice è molto più piccolo del kernel di un sistema operativo.
- *Dentro un programma*: moduli con compiti diversi. È il livello di cui le slide 14-43 rendono applicabili i confini.

### Slide 3 · Compartmentalisation example: SIM card in phone

> A SIM provides some trusted functionality (with a small TCB) to a larger untrusted application (with a larger TCB)

![Lezione 23, pagina 3](L23_p03.webp "50% 1400x628")

**Figura.** A sinistra, una SIM sotto un piccolo riquadro "trusted functionality". A destra, un riquadro "untrusted application" sopra una barra verde "OS" con il logo di Android, che poggia su una barra nera "main CPU". Una freccia tratteggiata con l'etichetta "calls" va dall'applicazione non fidata alla funzionalità fidata.

**Approfondimento.** La **TCB** (*Trusted Computing Base*, si veda la Lezione 1, slide 59) di una funzionalità è l'insieme di hardware e software dalla cui correttezza dipende la sua sicurezza.

- La SIM (*Subscriber Identity Module*) è una smart card con un proprio processore e una propria memoria. Conserva la chiave segreta dell'abbonato (Ki nel GSM, K nel 3G, 4G e 5G) e la usa per rispondere alle sfide di autenticazione della rete. La chiave non lascia mai la scheda: il telefono può solo chiedere alla SIM di calcolare una risposta.
- La funzionalità fidata, cioè l'autenticazione e il controllo del PIN, ha quindi una TCB piccola: il chip della SIM e il suo piccolo sistema operativo. Le app girano sulla CPU principale sotto Android, la cui TCB conta milioni di righe di codice.
- Un malware su un telefono compromesso può chiedere alla SIM di autenticarsi finché controlla il telefono, ma non può leggere la chiave e clonare la scheda. Una eSIM mantiene la stessa struttura, con il chip sicuro saldato sulla scheda madre.

### Slide 4 · Compartmentalisation for security

> 1. Divide systems into chunks - aka compartments, components,…
>
>    Different compartments for different tasks
> 2. Give minimal access rights to each compartment
>
>    aka principle of least privilege
> 3. Have strong encapsulation between compartments
>
>    so flaw in one compartment cannot corrupt others
> 4. Have clear and simple interfaces between compartments
>
>    exposing minimal functionality
>
> Benefits:
>
> - a. reduces TCB (Trusted Computing Base) for certain security-sensitive functionality
> - b. reduces the impact of any security flaws.

**Approfondimento.** I quattro passi sono una ricetta che il resto della lezione applica a livelli diversi.

1. *Dividere*: scegliere i compartimenti (processi, classi e package, enclave).
2. *Privilegio minimo* (Lezione 10, slide 15-19): ogni compartimento riceve solo i diritti che servono al suo compito, così un compartimento compromesso può fare poco.
3. *Incapsulamento forte*: un compartimento non deve poter mettere le mani dentro un altro, per esempio scrivendo nella sua memoria. I processi lo ottengono dal sistema operativo, i componenti Java dalla memory safety e dalla type safety (slide 14), le enclave dal processore.
4. *Interfacce chiare e semplici*: l'unico modo di entrare in un compartimento è la sua interfaccia, quindi l'interfaccia è la sua superficie d'attacco (Lezione 10, slide 28-30), che deve esporre il meno possibile e controllare ogni input.

I vantaggi: (a) una funzionalità critica per la sicurezza dipende solo dal proprio compartimento e dal meccanismo che fa rispettare i confini, cioè da meno codice da scrivere correttamente e da revisionare; (b) un difetto in un compartimento, per esempio un buffer overflow, dà all'attaccante solo i diritti di quel compartimento. Il browser Chrome (slide 13) e Android, dove ogni app gira come un proprio utente Linux (slide 12), ne sono esempi.

### Slide 5 · Sandboxing

> Runtime access control aka sandboxing is one of the standard ways to provide compartmentalisation.
>
> This involves
>
> 1. rights/permissions and
> 2. policies that give rights to parties - ie. that specify who is allowed to do what

**Approfondimento.** Una **sandbox** è la sabbiera in cui giocano i bambini: tutto ciò che succede dentro resta dentro. In sicurezza la parola fu usata in questo senso da Robert Wahbe, Steven Lucco, Thomas Anderson e Susan Graham nel loro articolo sul *software fault isolation* (1993), che confinava moduli non fidati in un unico spazio di indirizzamento, e divenne nota a tutti con la sandbox delle applet Java (1995).

- Il *controllo degli accessi a tempo di esecuzione* significa che ogni tentativo di usare una risorsa (aprire un file o una connessione di rete, chiamare un metodo sensibile) viene controllato mentre il programma gira, da un **reference monitor**. Il rapporto di James P. Anderson del 1972 per la US Air Force ne definì i requisiti: deve mediare ogni accesso, deve essere a prova di manomissione e deve essere abbastanza piccolo da poter essere verificato.
- I due ingredienti della slide sono quelli di ogni sistema di controllo degli accessi: i **permessi**, i diritti come "leggere il file X", e una **politica** che dice quale soggetto ha quale permesso. La slide 20 aggiunge il terzo ingrediente, i soggetti stessi: gli utenti per il sistema operativo, i domini di protezione per Java.

## Controllo degli accessi classico del sistema operativo (pagine 6-13)

### Slide 6 · Classical OS-based security (reminder)

![Lezione 23, pagina 6](L23_p06.webp "50% 1400x849")

**Figura.** Due riquadri arancioni, "process A" e "process B", poggiano su una barra verde "OS (incl. file system)", che poggia su una barra nera "Hardware (CPU, memory, I/O peripherals)"; sotto, le immagini di un processore, un modulo di memoria, un disco rigido e un monitor. Una freccia scende dal processo A attraverso il sistema operativo fino all'hardware, con accanto un poliziotto disegnato a fumetto. Un secondo poliziotto sta su una freccia dal processo A al processo B, segnata da un fulmine. A sinistra, una pergamena elenca gli "access control rights & policies" del sistema operativo.

**Approfondimento.** L'immagine è il classico **reference monitor** della slide 5, con il kernel del sistema operativo nella parte del poliziotto.

- *Accesso alle risorse*: un processo non può toccare direttamente l'hardware. Lo chiede al kernel con le system call (apri questo file, invia questo pacchetto), e il kernel confronta ogni richiesta con i diritti e le politiche prima di eseguirla: per i file, i bit dei permessi e le access-control list del file system.
- *Isolamento fra processi*: ogni processo ha il proprio spazio di indirizzamento virtuale, imposto dalla memory management unit del processore sotto il controllo del kernel, così il processo A non può leggere né scrivere la memoria del processo B (la freccia con il fulmine). I processi interagiscono solo attraverso canali controllati dal kernel: file, pipe, socket, segnali.
- I diritti appartengono all'**utente** per conto del quale gira un processo. Le slide successive mettono in discussione questa scelta.

### Slide 7 · Signs of OS access control

![Lezione 23, pagina 7](L23_p07_1.webp "33% 600x550")

![Lezione 23, pagina 7 (2)](L23_p07_2.webp "48% 860x480")

![Lezione 23, pagina 7 (3)](L23_p07_3.webp "50% 940x453")

**Figura.** Tre schermate di richieste del controllo degli accessi. Una finestra di iPhone, "Allow "Whisper" to access the following?", con un interruttore per **Notifications** ("Notifications may include alerts, sounds, and icon badges.") e uno per **Location** ("Location data may include data collected from GPS."). La finestra **User Account Control** di Windows: "Windows needs your permission to continue. If you started this action, continue." per "Advanced System Settings, Microsoft Windows", con i pulsanti Continue e Cancel e la nota "User Account Control helps stop unauthorized changes to your computer." Un avviso di iPhone, "“Google Maps” Would Like to Use Your Current Location", con i pulsanti Don’t Allow e OK.

**Approfondimento.** Queste finestre sono il punto in cui gli utenti incontrano il controllo degli accessi del sistema operativo.

- Sui telefoni ogni app gira in una sandbox, e i permessi sensibili (posizione, fotocamera, microfono, contatti, notifiche) li concede l'utente quando l'app ne ha bisogno la prima volta. iOS chiede al primo uso, e Android lo fa dalla versione 6.0 (2015); le versioni precedenti di Android elencavano tutti i permessi all'installazione, da accettare tutti insieme o per niente.
- **User Account Control** (UAC) è comparso in Windows Vista (2007): anche i programmi di un amministratore girano con i diritti di un utente standard, e Windows chiede conferma prima che un programma ottenga i diritti di amministratore. La finestra gira su un *desktop sicuro* separato, così gli altri programmi non possono cliccare "Continue" al posto dell'utente.
- Le richieste rendono l'utente parte della TCB, e funzionano solo se sono rare e comprensibili: se sono troppe, insegnano agli utenti a cliccare "OK" senza leggere (il principio dell'accettabilità psicologica, Lezione 10, slide 47).

### Slide 8 · Problems with OS access control

> 1. Size of the TCB
>
>    The Trusted Computing Base for OS access control is huge so there *will* be security flaws in the code. The only safe assumption: a malicious process on a typical OS (Linux, Windows, BSD, iOS, Android, ...) *will* be able to get superuser/root/administrator rights.
> 2. Too much complexity
>
>    The languages to express access control policy are very complex, so people *will* make mistakes
> 3. Not enough expressivity / granularity
>
>    Eg the OS cannot do access control *within* process, as processes are the ‘atomic’ units
>
> Note the fundamental conflict between the need for expressivity and the desire to keep things simple.

**Approfondimento.** Sulla slide la parola "huge" è scritta in lettere tre volte più grandi del resto.

1. *Dimensioni della TCB*: il controllo degli accessi del sistema operativo dipende dall'intero kernel, driver compresi, che per Linux sono decine di milioni di righe di C, e Windows è paragonabile. Ogni anno porta bug di *escalation locale dei privilegi* che permettono a un processo senza privilegi di diventare root, come Dirty COW (CVE-2016-5195) e Dirty Pipe (CVE-2022-0847) in Linux, quindi un progetto deve dare per scontato che un processo malevolo prima o poi otterrà i diritti di amministratore.
2. *Complessità*: i linguaggi per il controllo degli accessi hanno molti concetti (utenti, gruppi, permessi, ereditarietà, regole che negano oltre a permettere), e amministratori e sviluppatori li sbagliano. Le slide 9-10 ne danno un esempio.
3. *Granularità*: per il sistema operativo un processo è un unico soggetto con un unico insieme di diritti, quindi non può trattare un plugin in modo diverso dal browser che l'ha caricato (slide 11).

L'ultima frase è il dilemma di ogni sistema di controllo degli accessi: un linguaggio di politiche più espressivo può dire esattamente ciò che serve, ma è più difficile da capire e da usare correttamente. La Lezione 10, slide 21, descriveva la stessa tensione fra compartimentazione e semplicità.

### Slide 9 · Complexity problem (resulting in privilege escalation)

> UNIX access control uses 3 permissions (\`rwx\`) for 3 categories of users (\`owner,group,others\`), for files & directories.
>
> Windows XP uses 30 permissions, 9 categories of users, and 15 kinds of objects.
>
> Example common configuration flaw in XP access control, in 4 steps:
>
> 1. Windows XP uses \`Local Service\` or \`Local System\` services for privileged functionality (where UNIX uses \`setuid\` binaries)
> 2. The permission \`SERVICE_CHANGE_CONFIG\` allows *changing the executable* associated with a service
> 3. But... it *also* allows to change *the account under which it runs*, incl. to \`Local System\`, which gives maximum root privileges.
> 4. Many services mistakenly grant \`SERVICE_CHANGE_CONFIG\` to all \`Authenticated Users\`...

**Approfondimento.**

- *UNIX*: 3 × 3 bit di permesso (lettura, scrittura ed esecuzione per il proprietario, il gruppo e gli altri), più i bit speciali setuid, setgid e sticky. Il modello è semplice, e per alcune esigenze troppo grossolano, ed è per questo che Linux ha poi aggiunto anche le access-control list.
- *Windows* associa un'access-control list a ogni tipo di oggetto (file, chiavi di registro, servizi, processi, ...), con i numeri della slide, più l'ereditarietà e voci che negano oltre a permettere: un modello espressivo, e difficile da configurare correttamente.
- I *servizi* sono programmi che Windows esegue in background con account speciali: **LocalSystem**, che ha più diritti di un amministratore; **LocalService**, con all'incirca i diritti di un utente normale; e NetworkService, che può anche autenticarsi in rete come il computer. I servizi che girano come LocalSystem hanno il ruolo dei programmi setuid-root di UNIX (slide 43).
- *Il difetto*: ogni servizio ha la propria access-control list, e il diritto \`SERVICE_CHANGE_CONFIG\` permette a chi lo possiede di riconfigurare il servizio: sia il programma che esegue sia l'account con cui gira. Un utente che lo possiede può scrivere, per esempio, \`sc config <service> binPath= "C:\\evil.exe" obj= LocalSystem\` e poi riavviare il servizio, o aspettare il riavvio successivo: Windows esegue \`evil.exe\` come LocalSystem. Un servizio che concede questo diritto a tutti gli utenti autenticati permette a ogni utente di diventare l'account più potente della macchina.

Microsoft corresse i permessi di questi servizi nel marzo 2006, con il bollettino di sicurezza MS06-011, "Permissive Windows Services DACLs Could Allow Elevation of Privilege" (CVE-2006-0023), per Windows XP Service Pack 1 e Windows Server 2003.

### Slide 10 · Unintended privilege escalation in Windows XP

> Unintended privilege escalation due to misconfigured access rights of standard software packages in Windows XP:
>
> [S. Govindavajhala and A.W. Appel, Windows Access Control Demystified, 2006]
>
> Moral of the story (1) : KEEP IT SIMPLE
>
> Moral of the story (2) : If it is not simple, check the details

![Lezione 23, pagina 10](L23_p10.webp "50% 1400x463")

**Figura.** Un grafo di account e gruppi di Windows, tratto dall'articolo. Le frecce, alcune con l'etichetta "member", indicano l'appartenenza ai gruppi: Guest, Limited User e Network Service appartengono a **Everyone**; Limited User, Network Service e Local Service appartengono ad **Authenticated Users**. Le altre frecce mostrano come un account può ottenere i diritti di un altro, con l'etichetta del software responsabile: da Everyone, "Adobe" verso *any user of Adobe tools*, "AOL" verso *any user of AOL* e, tratteggiata, "Macromedia" verso **Local System**; da Authenticated Users, tratteggiate, "uPnP" e "SSDP" verso Local System; da Local Service, "uPnP" verso Local System; da Server Operators, "uPnP", "NetBT", "SCardSvr" e "SSDP" verso Local System; da Power Users, diverse frecce con l'etichetta "many" verso Local System.

**Approfondimento.** Sudhakar Govindavajhala e Andrew Appel (Princeton University) codificarono la configurazione del controllo degli accessi di macchine Windows XP, cioè le access-control list di file, chiavi di registro e servizi, come fatti e regole logiche, e fecero cercare a un motore di inferenza le catene di passi con cui un account può ottenere i diritti di un altro.

- Oltre ai servizi di Windows della slide 9 (UPnP, SSDP, NetBT, SCardSvr), la ricerca trovò pacchetti di Adobe, AOL e Macromedia configurati male. Quando un programma installa i suoi file o le sue chiavi di registro scrivibili da Everyone, qualunque utente può sostituirli, e il codice sostituito gira con i diritti del prossimo utente, o servizio, che usa il programma.
- *Morale (1)*: un modello più semplice lascia meno spazio agli errori (il principio di semplicità della Lezione 10).
- *Morale (2)*: quando il modello è comunque complesso, la configurazione va controllata nel dettaglio, preferibilmente con uno strumento come quello dell'articolo, perché nessuno può revisionare a mano migliaia di access-control list.

### Slide 11 · Limits in granularity

> OS can’t distinguish components *within* process, so can’t differentiate access control for them, or do access control between them

![Lezione 23, pagina 11](L23_p11.webp "50% 1400x998")

**Figura.** L'immagine della slide 6 con due moduli dentro il processo A: "trusted module A", con un angelo, e "untrusted module B", con un diavolo. Una freccia rossa tratteggiata dal modulo B al modulo A porta un punto interrogativo, e così le due frecce, una continua dal modulo A e una tratteggiata dal modulo B, che scendono verso il sistema operativo. Il poliziotto ora sta fuori dai processi, accanto al sistema operativo, con sopra un punto interrogativo rosso. A destra, il processo B, raggiunto dal processo A con la freccia del fulmine.

**Approfondimento.** Per il sistema operativo il processo A è un unico soggetto. I due moduli condividono lo spazio di indirizzamento, quindi il modulo B può leggere e scrivere la memoria del modulo A, ed entrambi hanno tutti i diritti del processo, quindi ogni system call di B è permessa esattamente quando lo sarebbe la stessa chiamata di A. Il sistema operativo non può né dare a B meno diritti (vede solo "process A") né controllare le chiamate da B ad A, che sono semplici salti dentro il processo. Casi tipici sono un browser e i suoi plugin, un server e le librerie di terze parti a cui è collegato, un editor e le sue estensioni. Tutte le librerie da cui dipende un programma girano con tutti i diritti del programma, ed è questo che rende così efficaci gli attacchi attraverso dipendenze compromesse (supply-chain attack).

### Slide 12 · Limitation of classic OS access control

> - A process has a fixed set of permissions. Usually, all permissions of the user who started it
> - Execution with reduced permission set may be needed temporarily when executing untrusted or less trusted code. For this OS access control may be too coarse.
>
> Remedies/improvements
>
> - allowing users to drop rights when they start a process
> - asking user approval for additional permissions at run-time
> - using different user accounts for different applications, as Android does
> - split a process into multiple processes with different access rights

**Approfondimento.** I quattro rimedi, con esempi in uso oggi:

- *Rinunciare ai diritti*: un server parte come root per aprire la porta 80 e poi passa a un utente senza privilegi; su Linux, seccomp permette a un processo di rinunciare alla maggior parte delle system call; OpenBSD ha \`pledge\` e \`unveil\`, con cui un programma dichiara le system call e i file di cui avrà ancora bisogno.
- *Chiedere a tempo di esecuzione*: le richieste della slide 7.
- *Un utente per applicazione*: Android dà a ogni app il proprio user ID Linux, così le app non possono leggere i file l'una dell'altra, e il controllo degli accessi del sistema operativo funziona per applicazione invece che per persona.
- *Dividere un processo*, la cosiddetta **privilege separation** (separazione dei privilegi): dal 2002 OpenSSH analizza l'input di rete in un processo figlio senza privilegi, mentre un piccolo monitor privilegiato fa il resto; Chrome fa lo stesso per il browser (slide 13); i server di posta qmail e Postfix sono costruiti come tanti piccoli processi con diritti diversi.

### Slide 13 · Example: compartmentalisation in Chrome

> The Chrome browser process is split into multiple OS processes
>
> One rendering engine per tab, plus one for trusted content (eg HTTPS certificate warnings)
>
> *no access to local file system and to each other*
>
> One browser kernel with *full user privileges*
>
> - (Complex!) rendering engine is black box for browser kernel
> - Plugins also run as different processes
> - *Advantage: size of the TCB drastically reduced*

![Lezione 23, pagina 13](L23_p13.webp "50% 963x650")

**Figura.** Quattro riquadri arancioni sovrapposti, uno dietro l'altro, ciascuno "rendering engine: handling HTML, CSS javascript, XML, DOM, rendering", sopra un riquadro verde "browser kernel: cookie & passwd database, network stack, TLS, window management". I testi della slide stanno a destra dei riquadri che descrivono. Il logo di Chrome a destra del titolo (non riprodotto).

**Approfondimento.** Il progetto è quello dell'articolo "The Security Architecture of the Chromium Browser" (2008), di Adam Barth, Collin Jackson, Charles Reis e del team di Google Chrome.

- Il **rendering engine** analizza ed esegue tutto ciò che arriva dal web (HTML, CSS, immagini, JavaScript): è la parte più complessa e più esposta di un browser. Ognuno gira in un processo in sandbox che non può aprire da solo file, connessioni o finestre: può solo inviare richieste al browser kernel, con messaggi fra processi.
- Il **browser kernel** gira con i diritti dell'utente e custodisce tutto ciò che ha valore: i cookie e le password salvate, la rete, il disco, lo schermo. Tratta i rendering engine come scatole nere: non si fida mai dei loro messaggi e controlla ogni richiesta, per esempio che un download venga salvato solo dove l'utente ha scelto.
- Gli autori trovarono che circa il 70% delle vulnerabilità che nell'anno precedente avevano permesso l'esecuzione di codice arbitrario in Internet Explorer, Firefox e Safari stavano nel rendering engine. In Chrome un bug del genere dà all'attaccante solo un processo in sandbox, e per uscirne serve un secondo exploit: è per questo che gli attacchi reali a Chrome concatenano un bug nel renderer con una fuga dalla sandbox (sandbox escape).
- Dal 2018 Chrome usa la **site isolation**: un processo di rendering per sito invece che per scheda, così un renderer compromesso, o un attacco a canale laterale come Spectre, raggiunge solo i dati di un sito.
- I *plugin* come Flash e Java erano codice nativo con tutti i diritti dell'utente. Eseguirli in processi separati, e più tardi in una sandbox, limitò i danni, finché i browser non li abbandonarono del tutto; Flash è finito nel 2020.

## Controllo degli accessi a livello di linguaggio (pagine 14-28)

### Slide 14 · Access control at the language level

> In a safe programming language, access control can be provided *within* a process, at language-level, because interactions between components can be restricted & controlled
>
> This makes it possible to have security guarantees in the presence of untrusted code (which could be malicious or just buggy)
>
> - *Without memory-safety, this is impossible. Why?*
>
>   Because B can access any memory used by A
> - *Without type-safety, it is hard. Why?*
>
>   Because B can pass ill-typed arguments to A's interface

![Lezione 23, pagina 14](L23_p14.webp "50% 1055x322")

**Figura.** Fra i primi due paragrafi, un riquadro arancione "process" che contiene "trusted module A", con un angelo, e "untrusted module B", con un diavolo; un poliziotto sta su una freccia punteggiata da B ad A.

**Approfondimento.** In un linguaggio safe il modulo B può influire sul modulo A solo attraverso l'interfaccia di A: chiamando i metodi di A, usando i campi che A rende visibili, passandogli oggetti. Il runtime può quindi mettere un reference monitor su queste interazioni, come fa il sistema operativo sulle system call.

- *Senza memory safety è impossibile*: in C il modulo B può calcolare qualunque indirizzo e leggere o sovrascrivere i dati di A, i suoi puntatori a funzione o gli indirizzi di ritorno sullo stack (Lezione 3). Nessun controllo sull'interfaccia aiuta, perché B non ha bisogno dell'interfaccia.
- *Senza type safety è difficile*: B potrebbe passare un intero dove A si aspetta un riferimento e far leggere o scrivere ad A qualunque indirizzo, o passare un oggetto di una classe inattesa che rompe gli invarianti di A. Gli attacchi di type confusion (Lezione 19, slide 27-28) sono esattamente il modo in cui funzionava la maggior parte delle fughe dalla sandbox di Java.
- Per questo la Lezione 19, slide 2, osserva che il sandboxing richiede memory safety e type safety, e per questo la macchina virtuale e il bytecode verifier, che controlla il codice scaricato prima che giri, fanno parte della TCB della sandbox (Lezione 19, slide 26).

### Slide 15 · Language-level sandboxing

![Lezione 23, pagina 15](L23_p15.webp "50% 1400x1074")

**Figura.** L'immagine della slide 11 con un'aggiunta: dentro il processo A, sotto i due moduli, un riquadro "Execution engine (eg Java or . NET VM)" con il suo poliziotto. Frecce punteggiate vanno da entrambi i moduli a quel poliziotto, e da lui giù fino al sistema operativo; il poliziotto del sistema operativo sta ancora fuori dal processo, accanto al sistema operativo.

**Approfondimento.** L'**execution engine**, la Java Virtual Machine o il Common Language Runtime di .NET, gira dentro il processo ed è l'unica via dei moduli verso il sistema operativo: ogni operazione su file o rete passa per le classi di libreria della piattaforma, che consultano il reference monitor della VM prima di agire. Il sistema operativo controlla ancora il processo nel suo insieme, quindi un modulo può fare solo ciò che permettono sia la VM sia il sistema operativo. È l'execution engine della Lezione 19, slide 16, quello che "isolates code from hardware".

### Slide 16 · Extensible applications

> Sandboxing individual parts of a program is useful if you trust some parts less than others
>
> This is especially the case for extensible applications, where at runtime an application can extend itself

![Lezione 23, pagina 16](L23_p16.webp "50% 1400x528")

**Figura.** Una nuvola "Internet" a sinistra. Una freccia con l'etichetta "Code extension", con un pezzo di puzzle, va da lì a un riquadro rosso "P", un programma fatto di pezzi di puzzle, che gira su una barra verde acqua "OS" sopra una barra verde "Resources".

**Approfondimento.** Un'*applicazione estensibile* carica nuovo codice mentre gira. Senza una sandbox, l'estensione di codice diventa parte del programma P e riceve tutti i diritti di P, che per il sistema operativo sono i diritti dell'utente. Esempi sono le estensioni dei browser, i plugin degli editor e degli ambienti di sviluppo, le macro nei documenti di office, i moduli dei web server e le mod dei videogiochi. Le slide 17-19 danno tre esempi storici, con una protezione crescente.

### Slide 17 · Example: browser plugin

![Lezione 23, pagina 17](L23_p17.webp "50% 1400x648")

**Figura.** L'immagine della slide 16 con un browser: un "Browser plugin" va da Internet a un riquadro rosso "Firefox", che gira su "libraries", su "OS", su "Resources".

**Approfondimento.** I vecchi plugin dei browser, scritti per l'interfaccia NPAPI di Netscape (1995) e usati da Flash, Java, Silverlight e dai lettori multimediali, erano codice nativo che il browser caricava nel proprio processo. Un bug in un plugin, o un plugin malevolo, aveva tutti i diritti del browser e quindi dell'utente, e per anni i plugin furono la principale via d'ingresso dei *drive-by download*, malware installato semplicemente visitando una pagina web. I browser prima spostarono i plugin in processi separati, poi li misero in una sandbox, e infine li eliminarono: Chrome abbandonò NPAPI nel 2015 e Firefox nel 2017, tenendo solo Flash fino alla sua fine nel 2020. Le *estensioni* dei browser di oggi sono JavaScript con permessi dichiarati, confinato dal browser.

### Slide 18 · Example: Java applet

![Lezione 23, pagina 18](L23_p18.webp "50% 1400x765")

**Figura.** La stessa immagine con una "Java applet": dentro il riquadro rosso "Firefox" c'è ora un riquadro "Java VM", e il pezzo di puzzle scaricato entra lì dentro.

**Approfondimento.** Un'**applet Java** era un programma scaricato da una pagina web ed eseguito dal plugin Java del browser (dal 1995). A differenza di un plugin nativo girava dentro una Java VM, nella **sandbox**: per impostazione predefinita un'applet non firmata non poteva leggere o scrivere file locali, avviare programmi o collegarsi a host diversi da quello da cui proveniva. I meccanismi delle slide 20-43 nacquero da questa sandbox. La sua TCB era grande: nel 2012-2013 gli attaccanti trovarono una serie di bug nella piattaforma Java (type confusion, difetti nella reflection e nelle classi di libreria) che permettevano alle applet di uscire dalla sandbox, e gli exploit kit li usarono su larga scala. I browser allora bloccarono Java per impostazione predefinita; Oracle deprecò le applet in Java 9 (2017) e rimosse il plugin per il browser in Java 11 (2018).

### Slide 19 · Example: JavaCard smartcard

![Lezione 23, pagina 19](L23_p19.webp "50% 1400x777")

**Figura.** Una nuvola "mobile phone network". Una freccia "code download", con un pezzo di puzzle e un fumetto "controlled by digital signatures on code", va a dei riquadri rossi "applet 1", "applet 2", …, "applet n", che girano su una barra verde acqua "Java Card VM & APIs" sopra una barra verde "smartcard hardware". Sotto la freccia, l'immagine di una SIM.

**Approfondimento.** **Java Card** è una versione ridotta di Java per le smart card: SIM, carte bancarie, passaporti elettronici. Una carta può ospitare diverse *applet* di parti diverse (l'operatore mobile, una banca, un'azienda di trasporti), e se ne possono caricare di nuove dopo l'emissione della carta; per le SIM anche over the air, attraverso la rete mobile.

- Il caricamento è controllato da firme digitali: secondo lo standard GlobalPlatform, la carta accetta nuovo codice solo se è autenticato con le chiavi dell'emittente della carta o di una parte che l'emittente ha autorizzato.
- Una volta installate, le applet sono separate dall'**applet firewall** della Java Card VM: un'applet non può accedere agli oggetti di un'altra applet, tranne quelli che l'altra condivide esplicitamente.
- Entrambe le protezioni fanno parte della TCB. Nel 2013 Karsten Nohl mostrò che alcune SIM autenticavano gli aggiornamenti over the air con il DES semplice, di cui riusciva a recuperare la chiave a 56 bit, così da poter firmare e installare una propria applet, e che su alcune carte l'implementazione di Java Card permetteva a un'applet malevola di uscire dalla sua sandbox e raggiungere gli altri segreti della carta.

### Slide 20 · Sandboxing with code-based access control

> Language platforms such as Java and .NET provide code-based access control
>
> - this treats different parts of a program differently
> - on top of the user-based access control of the OS
>
> Ingredients for this access control, as for any form of access control
>
> 1. permissions
> 2. components (aka protection domains)
>    - in traditional OS access control, this is the user ID
> 3. policies
>    - which gives permissions to components, ie. *who* is allowed to do *what*

**Approfondimento.** Nel **controllo degli accessi basato sul codice** il soggetto che possiede i permessi è un pezzo di *codice*, non un utente.

- Il sistema operativo chiede "*quale utente* sta eseguendo questo processo?". La piattaforma Java o .NET chiede anche "*quale codice* sta facendo la richiesta?": lo stesso utente può eseguire nello stesso processo una libreria fidata con molti diritti e un plugin scaricato quasi senza diritti.
- *Sopra* il sistema operativo: per il sistema operativo la VM è solo un processo, quindi i controlli della VM possono solo restringere ulteriormente. Un componente a cui la politica permette di scrivere un file fallisce comunque se l'utente non può scriverlo.
- I tre ingredienti sono quelli della slide 5, con i **domini di protezione** al posto degli user ID: un dominio di protezione raggruppa le classi che hanno la stessa origine e gli stessi firmatari, e quindi gli stessi permessi (slide 21-22).
- Java introdusse questo modello in Java 2 (JDK 1.2, 1998), e .NET ne ebbe una propria versione, la **Code Access Security**, fin dalla prima release (2002). Nessuno dei due si usa più: .NET Core non ha mai supportato la Code Access Security, e Java ha deprecato il suo Security Manager in Java 17 (2021) e l'ha disattivato definitivamente in Java 24 (2025). Oggi l'isolamento si fa soprattutto con processi, container e runtime WebAssembly, ma le idee delle prossime slide, in particolare lo stack walking, restano l'esempio classico di controllo degli accessi dentro un programma.

### Slide 21 · Code-based access control in Java

> Example configuration file that expresses a policy

\`\`\`
grant
 codebase "http://www.di.uniroma1.it/ds", signedBy "FPP",
 { permission
    java.io.FilePermission "/home/ds/parisi","read";
 };

grant
 codebase "file:/.*"
 { permission
    java.io.FilePermission "/home/ds/parisi","write";
 }
\`\`\`

**Figura.** A destra, l'etichetta "protection domains" con due frecce: una indica l'URL del primo \`codebase\`, l'altra quello del secondo \`codebase\`.

**Analisi del codice.** Un **policy file**, nella sintassi dell'implementazione predefinita delle policy di Java: per esempio il file \`java.policy\` del JDK, o un file indicato con \`-Djava.security.policy=...\`.

- *Che cosa dice.* Ogni voce \`grant\` descrive un dominio di protezione e i permessi che riceve. Nella prima, il codice scaricato da \`http://www.di.uniroma1.it/ds\` **e** firmato dalla chiave con alias \`FPP\` nel keystore può leggere \`/home/ds/parisi\`. Nella seconda, il codice caricato dal file system locale può scriverlo.
- *Domini di protezione.* \`codebase\`, da dove viene il codice, e \`signedBy\`, chi l'ha firmato, sono le prove (*evidence*) della slide 22: identificano il dominio, ed è per questo che le frecce indicano proprio loro. Una classe riceve i permessi di ogni voce a cui corrisponde, e per corrispondere alla prima voce deve venire da quel sito *ed* essere firmata da FPP.
- *Privilegio minimo.* Tutto ciò che non è concesso è vietato, e ogni permesso è ristretto, un'azione su un percorso: si confronti con \`AllPermission\` nella Lezione 10, slide 17. La Lezione 21, slide 3, elenca un policy file corretto fra le condizioni delle garanzie di sicurezza di Java.
- *Sviste.*
  - La seconda voce termina con \`}\` invece che con \`};\`: la sintassi chiude ogni voce con un punto e virgola, come fa la prima voce, quindi il parser segnalerebbe un errore.
  - \`"file:/.*"\` sembra un'espressione regolare, che il linguaggio delle policy non usa. Un \`codebase\` che termina con \`/*\` corrisponde alle classi e ai file JAR di una directory, uno che termina con \`/-\` a un intero sottoalbero, quindi tutto il codice locale è \`"file:/-"\`.
  - Un \`FilePermission\` per \`/home/ds/parisi\` copre solo quel percorso: i file nella directory sono \`/home/ds/parisi/*\`, l'intero sottoalbero è \`/home/ds/parisi/-\`.
  - La documentazione scrive la parola chiave \`codeBase\`, ma il parser non distingue maiuscole e minuscole, quindi \`codebase\` funziona.

### Slide 22 · Protection domains

> - Protection domains based on evidence
>   1. Where did it come from?
>      - where on the local file system (hard disk) or where on the internet
>   2. Was it digitally signed and if so by who?
>      - using a standard PKI
> - When loading a component, the Virtual Machine (VM) consults the security policy and remembers the permissions

**Approfondimento.**

- *Evidence* è il termine della Code Access Security di .NET per i fatti che il runtime raccoglie sul codice prima di deciderne i diritti: da dove viene (zona, sito, URL), chi l'ha pubblicato e firmato, il suo hash. Java usa i due fatti della slide, riuniti in un oggetto \`CodeSource\`: l'URL del codice e i certificati dei suoi firmatari.
- *Origine*: il codice dal disco locale può ricevere più fiducia del codice da Internet, e il codice di un sito più di quello di un altro.
- *Firma*: identifica l'autore del codice, attraverso un certificato emesso all'interno di una **PKI** (*Public Key Infrastructure*, in cui delle autorità di certificazione garantiscono che una chiave pubblica appartiene a un'identità), e garantisce che il codice non sia stato modificato dopo la firma. Non dice nulla sulla sicurezza del codice, solo di chi fidarsi e a chi dare la colpa.
- *Al caricamento*: il class loader assegna ogni classe a un \`ProtectionDomain\`, la sua code source insieme ai suoi permessi, quando definisce la classe. In seguito, un controllo deve solo cercare il dominio di ogni classe sullo stack delle chiamate (slide 30).

### Slide 23 · Permissions

> - Permissions represent a right to perform some actions. Examples:
>   - \`FilePermission(name, mode)\`
>   - \`NetworkPermission\`
>   - \`WindowPermission\`
> - Permissions have a set semantics, so one permission can be a superset of another one.
>   - E.g. \`FilePermission("*", "read")\` includes \`FilePermission("some_file.txt", "read")\`
> - Developers can define new custom permissions.

**Approfondimento.**

- In Java un permesso è un oggetto di una sottoclasse di \`java.security.Permission\`, con un *target* e, per alcuni tipi, delle *azioni*: \`new FilePermission("/tmp/log.txt", "read,write")\`. Fra le classi reali ci sono \`FilePermission\`, \`SocketPermission\` (host e porte, con azioni come \`connect\` e \`listen\`), \`PropertyPermission\`, \`RuntimePermission\` (per esempio \`exitVM\` e \`createClassLoader\`) e \`AWTPermission\`, che riguarda le finestre; i \`NetworkPermission\` e \`WindowPermission\` della slide sono nomi generici.
- *Semantica degli insiemi*: un permesso rappresenta un insieme di azioni permesse, e \`p.implies(q)\` verifica se l'insieme di \`p\` contiene quello di \`q\`. Per i file, \`*\` indica tutti i file di una directory e \`-\` tutti i file di un sottoalbero, quindi \`FilePermission("*", "read")\` copre ogni file della directory corrente e implica il permesso di leggere \`some_file.txt\` lì. \`AllPermission\` implica ogni permesso.
- *Permessi personalizzati*: un'applicazione può definire i propri, di solito estendendo \`BasicPermission\` (permessi identificati da un nome), per esempio un permesso di approvare pagamenti, e controllarli come quelli predefiniti.

### Slide 24-25 · Complication: methods calls

![Lezione 23, pagina 24](L23_p24.webp "50% 1400x954")

![Lezione 23, pagina 25](L23_p25.webp "50% 1400x1027")

Il codice nei due riquadri di pagina 25, trascritto dall'immagine della slide:

\`\`\`java
package trusted;
class Good {
    void m1 ()
     { ....
       System.delete file; }

}
\`\`\`

\`\`\`java
package evil;
class Bad {
  Good g;

  void f1 () { System.delete file; }

  void f2()
     { g.m1(); }
}
\`\`\`

**Figura (pagine 24-25).** La pagina 24 non ha titolo. Mostra due riquadri, la classe \`Good\` del package \`trusted\`, con un angelo, e la classe \`Bad\` del package \`evil\`, con un diavolo, sopra un riquadro "Virtual Machine" con un poliziotto e, sotto, un disco rigido. Entrambe le classi tentano di cancellare un file. Una freccia punteggiata va dal \`System.delete\` di \`Good\` attraverso il poliziotto fino al disco, con due spunte verdi; quella dal \`System.delete\` di \`Bad\` si ferma al poliziotto, con due croci rosse. La pagina 25, intitolata "Complication: methods calls", aggiunge a \`Bad\` il campo \`Good g;\` e il metodo \`f2()\`, che chiama \`g.m1()\`. Una freccia punteggiata va da quella chiamata a \`Good\`, e un'altra dal \`System.delete\` di \`Good\` attraverso il poliziotto giù fino al disco; il poliziotto ha sopra un punto interrogativo, e un fumetto chiede "Should the file be deleted ?".

**Analisi del codice.** Pseudo-Java: \`System.delete file;\` sta per "cancella un file" (in Java vero, \`new File(name).delete()\` o \`Files.delete(path)\`), e \`....\` per altro codice. Sulla slide, \`void f1 () { System.delete file; }\` va a capo su due righe; la pagina 24 mostra le stesse classi senza \`Good g;\` e \`f2\`.

- *Pagina 24*: la politica dà il diritto di cancellare file al dominio del package \`trusted\` e non a quello di \`evil\`, quindi la VM permette la cancellazione in \`Good.m1\` e rifiuta quella in \`Bad.f1\`. È il controllo degli accessi basato sul codice delle slide 20-23.
- *Pagina 25*: \`Bad.f2\` chiede a \`Good\` di cancellare il file per suo conto. Il codice che esegue \`System.delete\` appartiene a \`Good\`, che ha il permesso, ma la richiesta viene da \`Bad\`, che non ce l'ha. Se la VM guardasse solo il codice che esegue l'operazione, il codice non fidato potrebbe fare tutto ciò che un metodo fidato fa per lui. È il problema del **confused deputy**, a cui diede il nome Norm Hardy (1988): un programma dotato di autorità viene ingannato e la usa per qualcuno che non ce l'ha. La slide 26 elenca le risposte possibili.

### Slide 26 · Complication: method calls

> There are different possibilities here
>
> 1. allow action if top frame on the stack has permission
> 2. only allow action if all frames on the stack have permission
> 3. ....
>
> *Pros? Cons?*
>
> 1. is very dangerous: a class may accidentally expose dangerous functionality
> 2. is very restrictive: a class may want to, and need to, expose some dangerous functionality, but in a controlled way
>
> More flexible solution: stackwalking aka stack inspection

**Approfondimento.** Le opzioni applicate alla slide 25 (sulla slide, "top frame" e "all frames" sono sottolineati):

1. *Solo il frame in cima*: la VM controlla solo il metodo che esegue l'operazione, \`Good.m1\`, che ha il permesso, quindi il file viene cancellato. Ogni metodo fidato che fa qualcosa di pericoloso diventa un servizio per il codice non fidato, che il suo autore lo volesse o no: il confused deputy.
2. *Tutti i frame*: la VM controlla ogni metodo sullo stack delle chiamate, \`Good.m1\` e \`Bad.f2\`; \`Bad\` non ha il permesso, quindi la cancellazione viene rifiutata. È sicuro, ma allora il codice fidato non può mai offrire un'operazione pericolosa al codice non fidato, nemmeno una controllata con cura come "cancellare uno dei *propri* file temporanei" (slide 27).
3. Il \`....\` sta per la soluzione delle prossime slide. Lo **stack walking** controlla tutti i frame per impostazione predefinita, ma permette al codice fidato di dichiarare che si assume la responsabilità per i suoi chiamanti (slide 34). È sicuro come l'opzione 2 dove nessuno lo fa, e flessibile come l'opzione 1 dove un metodo fidato lo permette esplicitamente.

### Slide 27 · Exposing dangerous functionality, (in)securely

\`\`\`java
Class Good{
  public void unsafeMethod(File f){
     delete f; } // Could be abused by evil caller
  public void safeMethod(File f) {
        .... // lots of checks on f;
     if all checks are passed, then delete f;}
          // Cannot be abused, assuming checks are bullet-proof
  public void anotherSafeMethod(){
     delete "/tmp/bla"; }
          // Cannot be abused, as filename is fixed.
          //  Assuming this file is not important..
}
\`\`\`

(Sulla slide le virgolette intorno a \`/tmp/bla\` sono tipografiche; nel codice vero sono \`"\`.)

**Analisi del codice.** Pseudo-Java, con \`Class\` scritto con la C maiuscola, \`delete f;\` per la cancellazione di un file e una condizione scritta in inglese. Mostra tre modi in cui il codice fidato può offrire la cancellazione ai suoi chiamanti.

- *\`unsafeMethod\`* cancella qualunque file riceva. Se il codice non fidato può chiamarlo, e la VM controlla solo il frame in cima, il codice non fidato può cancellare qualunque file che la classe fidata possa cancellare.
- *\`safeMethod\`* prima controlla il suo argomento, per esempio che il file stia nella directory temporanea del chiamante, e cancella solo se i controlli passano. È sicuro se i controlli sono giusti ("bullet-proof"), e solo allora: i controlli sui nomi di file sono notoriamente difficili da fare bene, a causa di \`..\`, dei link simbolici e dei molti modi di scrivere lo stesso percorso (Lezione 5, slide 23-24).
- *\`anotherSafeMethod\`* cancella un file fisso, quindi il chiamante decide solo *quando* succede. Anche questo può contare, per esempio se un altro programma fa affidamento su quel file, come ammette l'ultimo commento.

La domanda è come la VM possa lasciare che i chiamanti non fidati usino \`safeMethod\` e \`anotherSafeMethod\` rifiutando invece \`unsafeMethod\`. La slide 28 prova con la visibilità; la slide 39 dà la risposta con lo stack walking.

### Slide 28 · Using visibility to control access?

\`\`\`java
Class Good{
  private void unsafeMethod(File f){
     delete f; } // Could be abused by evil caller
  public void safeMethod(File f) {
        .... // lots of checks on f;
     if all checks are passed, then delete f;}
          // Cannot be abused, assuming checks are bullet-proof
  public void anotherSafeMethod(){
     delete "/tmp/bla"; }
          // Cannot be abused, as filename is fixed.
          //  Assuming this file is not important..
}
\`\`\`

(Sulla slide le virgolette intorno a \`/tmp/bla\` sono tipografiche; nel codice vero sono \`"\`.)

> Making the unsafe method *invisible* to untrusted code helps, but is error-prone.. Some public method may call this private method and indirectly expose access to it
>
> Hence: stackwalking

**Figura.** Il testo sta in un riquadro giallo a destra, che nasconde la fine di due righe di codice ("evil caller" e "te f;}").

**Analisi del codice.** La classe della slide 27, con \`unsafeMethod\` ora \`private\`.

- Il codice non fidato non può più chiamare direttamente \`unsafeMethod\`. La visibilità è controllata dal compilatore e, cosa più importante, dalla VM, quindi nemmeno un bytecode scritto a mano può chiamare un metodo privato di un'altra classe.
- Ma la visibilità protegge il metodo, non ciò che il metodo fa. Qualunque metodo pubblico di \`Good\` che chiami \`unsafeMethod\` con un argomento proveniente dal suo chiamante riapre il buco, e in una classe grande è facile lasciarsene sfuggire uno, oggi o in una versione futura. La visibilità è anche tutto o niente: un metodo può essere chiamato da tutti o da nessuno fuori dalla sua classe (o dal suo package), senza modo di dire "solo dal codice con il permesso giusto".
- La visibilità si può anche aggirare: la reflection può chiamare metodi privati con \`setAccessible(true)\` (Lezione 21, slide 11-12) a meno che la sandbox non lo vieti, e prima di Java 11 il compilatore trasformava i membri privati usati dalle inner class in metodi di accesso visibili nel package (Lezione 21, slide 16).

Da qui lo stack walking, che lega il controllo ai permessi dei chiamanti invece che ai nomi dei metodi.

## Stack walking (pagine 29-43)

### Slide 29 · Stack walking

> - Every resource access or sensitive operation protected by a demandPermission(P) call for an appropriate permission P
>   - no access without asking permission!
> - The algorithm for granting permission is based on *stack inspection* aka *stack walking*
>
> Stack inspection first implemented in Netscape 4.0, then adopted by Internet Explorer, Java, .NET

**Approfondimento.**

- Ogni operazione sensibile della libreria della piattaforma comincia con un controllo. In Java, per esempio, il costruttore di \`FileInputStream\` chiama \`SecurityManager.checkRead(name)\`, che chiama \`AccessController.checkPermission(new FilePermission(name, "read"))\`: il \`demandPermission(P)\` della slide, un nome che viene dal \`Demand\` di .NET. I controlli sono scritti una volta sola, nella libreria fidata, e il codice non fidato non può saltarli, perché può raggiungere i file solo attraverso quella libreria (slide 15).
- La **stack inspection** decide guardando lo stack delle chiamate del thread corrente: la catena di chiamate di metodo che ha portato al controllo, ognuna appartenente a una classe e quindi a un dominio di protezione.
- *Storia*: Netscape Communicator 4.0 (1997) usava la stack inspection per applet e script firmati, con chiamate come \`netscape.security.PrivilegeManager.enablePrivilege\`; Internet Explorer 4.0 di Microsoft aveva un modello simile nella sua Java VM; Java lo adottò in Java 2 (1998) con \`AccessController\`, e .NET nella sua Code Access Security. Dan Wallach ed Edward Felten lo descrissero formalmente in "Understanding Java Stack Inspection" (IEEE Symposium on Security and Privacy, 1998). La Lezione 21, slide 2, elenca "sandboxing based on stackwalking" fra le funzioni di sicurezza della piattaforma Java.

### Slide 30 · Components and permissions in VM memory

![Lezione 23, pagina 30](L23_p30.webp "50% 1330x1022")

**Figura.** Dentro una cornice, tre componenti, ciascuno collegato a un'ellisse con i suoi permessi: "Component 2" a "Permissions of component 2", "Component 1" a "Permissions of component 1", e "System Component" ad "all Permissions".

**Approfondimento.** È il risultato a tempo di esecuzione della slide 22: quando la VM carica un componente, conserva insieme a esso i permessi che la politica gli concede. In Java ogni classe punta al suo \`ProtectionDomain\`, che contiene la code source e i permessi. Le classi della piattaforma stessa, caricate dal bootstrap class loader, appartengono al *dominio di sistema*, che ha tutti i permessi. Devono essere fidate, perché sono loro a eseguire le operazioni pericolose, come aprire file, per conto di tutti: fanno parte della TCB, e i controlli delle prossime slide decidono quando possono agire.

### Slide 31 · Thread e domini di protezione (schema)

![Lezione 23, pagina 31](L23_p31.webp "50% 1400x936")

**Figura.** La slide non ha titolo. Una cornice "Process" contiene tre regioni colorate, con l'etichetta "Protection domains": una verde con i componenti C1, C2 e C3, una arancione con C4 e C5, e una gialla con C6, C7 e C8. Una curva verde con l'etichetta "Thread" entra da sinistra attraverso C3, sale fino a C2, passa a C7 nel dominio giallo e termina in C5 in quello arancione.

**Approfondimento.** Due divisioni indipendenti. Il codice è diviso in **domini di protezione**, in base alla sua origine e ai suoi firmatari; l'esecuzione è divisa in **thread**. Un thread non è confinato in un dominio: ogni chiamata di metodo può portarlo nel codice di un altro dominio, quindi in ogni momento il suo stack delle chiamate contiene frame di diversi domini. Qui il thread è partito in C3, che ha chiamato C2, che ha chiamato C7, che ha chiamato C5: lo stack della slide 32. Lo stack walking deve decidere i diritti di quali domini contano quando il thread, mentre esegue C5, chiede una risorsa.

### Slide 32 · Stack walking: basic concepts

> Suppose thread T tries to access a resource
>
> Basic algorithm:
>
> access is allowed iff *all* components on the call stack have the right to access the resource
>
> ie
>
> - rights of a thread is the *intersection* of rights of all outstanding method calls
>
> Stack for thread T: C5 called by C7 called by C2 and C3

![Lezione 23, pagina 32](L23_p32.webp "17% 309x820")

**Figura.** Lo stack delle chiamate del thread T, dall'alto: C5 (arancione), C7 (giallo), poi C2 e C3 insieme in un unico blocco verde.

**Approfondimento.** L'algoritmo di base è l'opzione 2 della slide 26.

- *Iff* significa "se e solo se" (*if and only if*).
- Se R(orange), R(yellow) e R(green) sono i permessi dei tre domini sullo stack, il thread può fare esattamente ciò che sta in R(orange) ∩ R(yellow) ∩ R(green): l'**intersezione**. C2 e C3 appartengono allo stesso dominio, quindi quel dominio conta una volta sola.
- Le chiamate di metodo *outstanding* sono quelle iniziate e non ancora terminate, cioè i frame attualmente sullo stack. Quando C5 ritorna, i diritti del thread non dipendono più da esso.
- La regola esclude il confused deputy della slide 25: \`Bad.f2\` è sullo stack sotto \`Good.m1\`, quindi la cancellazione fallisce. Fa anche dipendere i diritti di un thread dall'intera catena di chiamate, che è il prezzo discusso nella slide 33.

### Slide 33 · Stack walking

> Basic algorithm is *too restrictive* in some cases
>
> E.g.
>
> - allowing an untrusted component to delete some specific files
> - giving a partially trusted component the right to open specially marked windows (eg. security pop-ups) without giving it the right to open arbitrary windows
> - giving an app the right to phone certain phone numbers (eg. only domestic ones, or only ones in the mobile’s phonebook)

**Approfondimento.** In tutti e tre gli esempi un componente meno fidato dovrebbe ottenere una parte *controllata* di un diritto pericoloso, attraverso codice fidato che controlla i dettagli:

- cancellare solo alcuni file, per esempio i propri file temporanei, attraverso un metodo fidato che controlla il nome;
- aprire solo finestre contrassegnate in modo speciale: le finestre aperte dalle applet Java portavano un banner di avvertimento, così un'applet non poteva imitare una finestra di sistema che chiede la password (per aprire una finestra senza il banner serviva un permesso);
- chiamare solo alcuni numeri: i malware per telefoni hanno fatto soldi chiamando o mandando SMS a numeri a tariffa maggiorata.

Con l'algoritmo di base il componente non fidato è sullo stack, quindi i controlli del codice fidato sono inutili: l'operazione viene rifiutata comunque. Da qui i modificatori della slide 34.

### Slide 34 · Stack walk modifiers

> - Enable_permission(P):
>   - means: don’t check my callers for this permission, I take full responsibility
>   - This is essential to allow *controlled* access to resources for less trusted code
> - Disable_permission(P):
>   - means: don’t grant me this permission, I don’t need it
>   - This allows applying the *principle of real privilege* (ie. only give or ask the privileges *really* needed, and *only when* they are really needed)

**Approfondimento.**

- **Enable permission** è il modo in cui il codice fidato dice "mi assumo la responsabilità": lo stack walk si ferma al suo frame, e i chiamanti sotto di esso non vengono controllati (slide 38). Il metodo deve allora controllare da sé le richieste dei suoi chiamanti (slide 39). In Java è \`AccessController.doPrivileged(action)\`, che esegue \`action\` con tutti i permessi della classe chiamante (da Java 8 una variante ne asserisce solo un sottoinsieme elencato); in .NET era \`Assert()\`, in Netscape \`enablePrivilege\`.
- **Disable permission** va nella direzione opposta: un metodo rinuncia a un permesso che ha, per sé e per il codice che chiama (slide 37). .NET aveva \`Deny()\` e \`PermitOnly()\`. Java non ha un disable, ma ottiene lo stesso effetto eseguendo il codice dentro \`doPrivileged\` con un \`AccessControlContext\` ristretto: lo stack walk allora controlla anche quel contesto, quindi il codice può usare al massimo i suoi permessi.
- Il "*principle of real privilege*" è il principio del privilegio minimo (Lezione 10, slide 15-19), come mostra la spiegazione fra parentesi: diritti solo dove servono, e solo per il tempo in cui servono.

### Slide 35-37 · Stack walk modifiers: examples

> (35) Will DemandPermission(P1) succeed ?
>
> DemandPermission(P1) fails because PD1 does not have Permission P1
>
> (36) Will DemandPermission(P1) succeed ?
>
> DemandPermission(P1) succeeds
>
> (37) Will DemandPermission(P2) succeed ?
>
> DemandPermission(P2) fails

![Lezione 23, pagina 35](L23_p35.webp "50% 1400x385")

![Lezione 23, pagina 36](L23_p36.webp "50% 1400x436")

![Lezione 23, pagina 37](L23_p37.webp "50% 1400x451")

**Figura (pagine 35-37).** Tre domini di protezione in fila, uniti da linee con l'etichetta "calls": PD1 chiama PD2, che chiama PD3, che chiama \`demandPermission(P1)\` (a pagina 37, \`demandPermission(P2)\`). Sotto ogni dominio un'ellisse elenca i suoi permessi: PD1 ha P4 e P2, PD2 ha P1 e P2, PD3 ha P1, P2 e P3. La pagina 36 aggiunge "EnablePermission(P1)" sopra PD2; la pagina 37 aggiunge "DisablePermission(P2)" sopra i domini, fra PD1 e PD2.

**Approfondimento.** L'algoritmo della slide 38 applicato ai tre casi. Lo stack walk parte da PD3, in cima allo stack, e scende.

- *Pagina 35, nessun modificatore*: PD3 ha P1, PD2 ha P1, PD1 no, quindi la richiesta fallisce. In modo equivalente, i diritti del thread sono {P4, P2} ∩ {P1, P2} ∩ {P1, P2, P3} = {P2}, senza P1.
- *Pagina 36, PD2 abilita P1*: PD3 ha P1; PD2 ha P1 e l'ha abilitato, quindi lo stack walk si ferma lì e la richiesta riesce senza guardare PD1. PD2 garantisce per la richiesta, ed è responsabile di aver controllato ciò che PD1 gli ha chiesto di fare. L'abilitazione funziona solo per un permesso che il dominio possiede: se PD1 avesse chiamato EnablePermission(P1), lo stack walk fallirebbe comunque a PD1, perché il controllo che il frame abbia il permesso viene prima.
- *Pagina 37, P2 disabilitato*: tutti e tre i domini hanno P2, quindi senza il modificatore la richiesta riuscirebbe. Chiunque fra PD1 e PD2 l'abbia disabilitato, lo stack walk raggiunge quel frame e lancia un'eccezione. Un dominio disabilita un permesso quando chiama codice che non dovrebbe usarlo, per esempio un plugin, anche se il dominio di quel codice lo possiede.

### Slide 38 · Stack walking: algorithm

> On creating new thread:
>
> new thread inherit access control context of creating thread
>
> DemandPermission(P) algorithm:
>
> 1. for each caller on the stack, from top to bottom: if the caller
>    - a) lacks Permission P: throw exception
>    - b) has disabled Permission P: throw exception
>    - c) has enabled Permission P: return
> 2. check inherited access control context

**Approfondimento.**

- *Dall'alto in basso*: dal metodo che ha fatto la richiesta giù fino al primo metodo del thread. L'ordine dei test conta: (a) viene prima di (c), quindi un chiamante non può abilitare un permesso che non ha, e un'abilitazione copre solo i chiamanti sotto di essa.
- *Return* significa successo: un frame che ha il permesso e l'ha abilitato garantisce per tutto ciò che sta sotto di lui.
- *Passo 2*: se lo stack walk raggiunge il fondo dello stack senza fermarsi, il controllo prosegue con l'**inherited access control context**: i domini che erano sullo stack del thread padre quando ha creato questo thread. Senza questo passo, il codice non fidato potrebbe sfuggire al controllo avviando un nuovo thread che esegue codice fidato per suo conto: lo stack del nuovo thread conterrebbe solo frame fidati. In Java, il costruttore di \`Thread\` salva \`AccessController.getContext()\` nel nuovo thread proprio per questo.
- \`AccessController.checkPermission\` di Java funziona così, con i frame di \`doPrivileged\` nel ruolo dei permessi abilitati. Non controlla i frame uno per uno: raccoglie i domini di protezione distinti sullo stack fino al primo frame privilegiato, e controlla ogni dominio una volta sola, con lo stesso risultato.

### Slide 39 · Using stack walking to restrict access to functionality

\`\`\`java
Class Good{
   public void unsafeMethod(File f){
      delete f; }
   public void safeMethod(File f) {
      ... // lots of checks on f;
      enablePermission (FileDeletionPermission);
      delete f;}
   public void anotherSafeMethod(){
      enablePermission (FileDeletionPermission);
      delete "/tmp/bla"; }
}
\`\`\`

(Sulla slide le virgolette intorno a \`/tmp/bla\` sono tipografiche; nel codice vero sono \`"\`.)

> *“I take full responsibility for my callers”*

**Figura.** La frase sta in un riquadro giallo a destra, che indica l'\`enablePermission\` di \`safeMethod\`.

**Analisi del codice.** La classe della slide 27, ora protetta con lo stack walking.

- *\`unsafeMethod\`* non abilita nulla. Quando lo chiama codice non fidato, lo stack walk raggiunge il chiamante non fidato, che non ha il permesso, e la cancellazione fallisce; quando lo chiama codice fidato, funziona. Il metodo non è più pericoloso, senza alcun cambiamento alla sua visibilità.
- *\`safeMethod\`* controlla il suo argomento e poi abilita il permesso, quindi lo stack walk si ferma a \`Good\`: un chiamante non fidato può cancellare file, ma solo quelli che superano i controlli. \`Good\` si assume la "full responsibility" per i suoi chiamanti.
- *\`anotherSafeMethod\`* abilita per qualunque chiamante il permesso di cancellare il suo file fisso.
- *In Java vero* \`FileDeletionPermission\` sarebbe \`new FilePermission(path, "delete")\`, e l'abilitazione è una chiamata a \`doPrivileged\` intorno all'operazione:

\`\`\`java
public void safeMethod(File f) {
    // lots of checks on f
    AccessController.doPrivileged((PrivilegedAction<Boolean>) () -> f.delete());
}
\`\`\`

Il privilegio finisce quando l'azione ritorna, quindi non può restare abilitato per errore.

### Slide 40 · Typical programming pattern

> The typical programming pattern in privileged components, esp. in public methods accessible by untrusted code:

\`\`\`java
public methodExposingScaryFunctionality (A a, B b){
   ....; do security checks on arguments a and b
   enable privileges (P1,P2);
   do the dangerous stuff that needs these privileges;
   disable privileges;
   .... }
\`\`\`

> in keeping with the principle of least privilege

**Analisi del codice.** Pseudocodice dello schema (al metodo manca anche il tipo di ritorno):

1. *Prima controllare gli argomenti*, finché il metodo gira ancora senza privilegi aggiuntivi: dopo l'abilitazione, il metodo agisce con i propri diritti su dati che vengono da codice non fidato.
2. *Abilitare solo i privilegi necessari*, qui P1 e P2, non tutti quelli del dominio.
3. *Fare solo l'operazione pericolosa* nella parte privilegiata, e tenere quella parte il più corta possibile.
4. *Disabilitare* i privilegi appena finito, così il resto del metodo, e tutto ciò che chiama, gira senza di essi.

È il privilegio minimo nella portata e nel tempo ("minimize attack surface in time", Lezione 10, slide 30). In Java, i passi 2-4 sono un'unica chiamata a \`doPrivileged\` la cui azione è la parte privilegiata; da Java 8 la chiamata può elencare i permessi da abilitare.

### Slide 41-42 · Spot the security flaw? / TOCTOU attack (Time of Check, Time of Use)

\`\`\`java
Class Good{
  public void m1 (String filename) {
       lot of checks on filename;
       enablePermission (FileDeletionPermission);
       delete(filename);}
   public void m2( byte[] filename){
       lot of checks on filename;
       enablePermission (FileDeletionPermission);
       delete(filename);}
}
\`\`\`

> (42) m1 is secure, because Strings are immutable
>
> m2 is insecure, because byte arrays are mutable: an attacker could change the value of filename after the checks, in a multi-threaded execution

**Figura (pagina 42).** Le risposte stanno in due riquadri gialli a destra, che indicano le dichiarazioni di \`m1\` e \`m2\`.

**Analisi del codice.** La pagina 41 pone la domanda; la pagina 42 aggiunge le risposte e il titolo. A pagina 42 il secondo \`enablePermission (FileDeletionPermission)\` non ha il punto e virgola, là dove la punta di un riquadro raggiunge la riga.

- *Il difetto*: \`m2\` riceve un riferimento a un array di byte che il chiamante tiene ancora. Fra i controlli (*time of check*) e \`delete\` (*time of use*), un altro thread dell'attaccante può sovrascrivere l'array, per esempio sostituendo un nome innocuo che ha superato i controlli con il nome di un file importante. La cancellazione gira con il permesso che \`Good\` ha abilitato, quindi riesce. È una race **TOCTOU** (Lezione 11, slide 19), qui dentro un singolo programma.
- *Perché \`m1\` è sicuro*: una \`String\` non può cambiare dopo essere stata creata (Lezione 22, slide 14-17), quindi il nome controllato è il nome usato. La Lezione 19, slide 40-41, aveva fatto lo stesso confronto fra un array e una stringa.
- *La correzione*: copiare l'input mutabile prima di controllarlo, e da lì in poi usare solo la copia, per esempio \`byte[] name = filename.clone();\`, o convertirlo subito in una \`String\`. La copia deve essere la prima cosa che il metodo fa: una copia fatta dopo i controlli ha lo stesso problema.

### Slide 43 · Programming language platform vs OS

> Note the similarity between
>
> - methods which enable some permissions
> - Linux \`setuid root\` programs or Windows Local System Services which can be started by any user, but then run in admin mode
> - OS systems calls invoked from a user program
>
> All are trusted services that elevate the privileges of their clients
>
> - hopefully in a secure way...
> - if not: privilege elevation attacks
>
> In any code review, such code obviously requires extra attention!

**Approfondimento.** Tre versioni di un unico meccanismo: codice fidato che gira con più diritti di chi lo chiama.

- Un metodo Java che abilita un permesso (slide 39) gira con i diritti del proprio dominio per conto di chiamanti meno fidati.
- Un programma **setuid root** su Linux, come \`passwd\` o \`sudo\`, può essere avviato da qualunque utente ma gira come root; un servizio Windows che gira come LocalSystem (slide 9) serve le richieste di utenti normali.
- Una **system call** è il kernel che fa, con tutti i suoi diritti, ciò che un processo utente ha chiesto.

In ogni caso il chiamante sceglie gli input, quindi un bug nei controlli dà al chiamante i diritti del codice privilegiato: un attacco di **privilege elevation** (o escalation dei privilegi). Due esempi hanno dato root a qualunque utente locale su Linux: Baron Samedit, un heap overflow in \`sudo\` (CVE-2021-3156, 2021), e PwnKit, nel programma setuid \`pkexec\` (CVE-2021-4034, 2022). Questo codice fa parte della TCB della compartimentazione, quindi in una code review viene per primo: ogni input dal lato meno privilegiato deve essere validato prima dell'operazione privilegiata.

## Sandboxing basato sull'hardware (pagine 44-47)

### Slide 44 · Sandboxing in unsafe languages

> - Unsafe languages cannot provide sandboxing at language level
> - An application written in an unsafe language could still use OS sandboxing by splitting the code across different processes (as e.g. Chrome does)
> - An alternative approach: use sandboxing support provided by underlying hardware
> - Additional possible benefit: drastically reducing the size of TCB by keeping OS outside the TCB for executing security-sensitive code
>   - Less flexible than eg. Java sandboxing, but more secure by having a smaller TCB:
>     - the "platform", incl. VM and OS, no longer in the TCB

**Approfondimento.**

- In C o C++ ogni componente può leggere e scrivere tutta la memoria del suo processo, quindi il linguaggio non può separare i componenti (slide 14).
- Il *sandboxing del sistema operativo* mette i componenti in processi diversi con meno diritti (slide 12-13), al prezzo di una comunicazione più lenta fra loro e di un progetto più complesso. Una terza possibilità è il *software fault isolation* (slide 5): il compilatore aggiunge controlli che confinano gli accessi in memoria di un modulo. I runtime WebAssembly funzionano così, e Firefox li usa (con il framework RLBox) per isolare alcune sue librerie scritte in C.
- *Supporto hardware*: il processore fa rispettare il confine di una regione protetta (slide 45-47). Poiché a far rispettare il confine è la CPU, non il sistema operativo, la protezione può valere anche contro il sistema operativo, che allora esce dalla TCB del codice protetto. La Lezione 2, slide 14, elenca Intel SGX fra le contromisure a livello hardware.
- *Meno flessibile*: l'hardware offre pochi confini fissi, non un linguaggio di politiche con permessi a grana fine e stack walking. *Più sicuro*: la TCB è il processore più il codice protetto, invece di un kernel di sistema operativo o di una VM con milioni di righe.

### Slide 45 · Secure enclaves

> - Enclaves isolates part of the code together with its data
>   - Code outside the enclave cannot access the enclave's data
>   - Code outside the enclave can only jump to valid entry points for the code in the enclave
> - Less flexible than stack walking:
>   - Code in the enclave cannot inspect the stack as the basis for security decisions
>   - Not such a rich collection of permissions, and programmer cannot define his own permissions
> - More secure, because
>   - OS & Java VM (Virtual Machine) are not in the TCB
>   - Also some protection against physical attacks is possible

**Approfondimento.**

- Un'**enclave** è una parte della memoria di un processo, con codice e dati, che il processore protegge. Il codice esterno non può leggerla né modificarla, qualunque sia il suo livello di privilegio, e può entrarvi solo dai punti di ingresso dichiarati, quindi non può saltare a metà di una funzione e scavalcarne i controlli, come farebbe un attacco di code reuse.
- *Meno flessibile*: la protezione è un unico confine, dentro o fuori, senza permessi e senza stack walking: l'enclave deve controllare da sé chi la sta chiamando e che cosa le si chiede.
- *Più sicuro*: il sistema operativo e la Java VM sono fuori dalla TCB, quindi un kernel compromesso non può leggere i segreti dell'enclave.
- *Attacchi fisici*: con SGX, la memoria dell'enclave è cifrata e protetta nell'integrità ogni volta che lascia il processore, quindi chi intercetta il bus della memoria o legge i chip di memoria (un attacco cold boot) vede solo testo cifrato.
- I canali laterali restano il punto debole: attacchi come Foreshadow (2018), Plundervolt (2019) e SGAxe (2020) hanno estratto segreti da enclave SGX sfruttando difetti del processore stesso.

### Slide 46 · Enclaves using Intel SGX

> Intel SGX provides hardware support for enclaves
>
> - protecting confidentiality & integrity of enclave’s code & data
> - providing a form of Trusted Execution Environment (TEE)
>
> This not only protects the enclave from the rest of the program, but also from the underlying Operating System!
>
> - Hence example use cases include
>   - Running your code on cloud service you don’t fully trust: cloud provider cannot read your data or reverse-engineer your code
>   - DRM (Digital Rights Management): decrypting video content on user’s device without user getting access to keys
> - Some concerns about Intel’s business model & level of control: will only code signed by Intel be allowed to run in enclaves?

**Approfondimento.**

- **Intel SGX** (*Software Guard Extensions*) è comparso con i processori Skylake (2015). Le pagine delle enclave stanno in un'area di memoria riservata e cifrata, e il processore ne permette l'accesso solo al codice che gira dentro l'enclave.
- Un **TEE** (*Trusted Execution Environment*) è un ambiente di esecuzione che garantisce la riservatezza e l'integrità del codice e dei dati che contiene. Altri TEE sono ARM TrustZone, che divide il processore in un "secure world" e un "normal world", e le macchine virtuali confidenziali di AMD SEV-SNP e Intel TDX, che proteggono un'intera macchina virtuale dall'hypervisor del fornitore cloud.
- *Attestazione*: un'enclave può ottenere dal processore un rapporto firmato del proprio codice (un suo hash), che una parte remota controlla prima di mandarle qualunque segreto. È così che un cliente sa che il cloud esegue il codice previsto; il sistema operativo e l'hypervisor del fornitore sono fuori dalla TCB, e il cliente deve fidarsi solo di Intel e del proprio codice.
- *DRM*: SGX era richiesto per riprodurre i dischi Ultra HD Blu-ray sui PC, quindi quando Intel tolse SGX dai suoi processori desktop di 11ª e 12ª generazione (2021-2022), i PC basati su di essi non poterono più riprodurre quei dischi. SGX resta sui processori Intel per server.
- *Il controllo di Intel*: all'inizio un'enclave poteva girare in produzione solo se la sua chiave di firma era stata approvata da Intel, cosa che rendeva Intel il guardiano di ciò che gira nelle enclave. I processori successivi (con il *Flexible Launch Control*) lasciano decidere al proprietario della piattaforma.

### Slide 47 · Execution-aware memory protection

> A more light-weight approach to get secure enclaves
>
> - access control based on the value of the program counter, so that some memory region can only be accessed by a specific part of the program code
> - This provides similar encapsulation boundary inside process as SGX
>   - Eg. crypto keys can be made only accessible from the module with the encryption code, and the possible impact of a buffer overflow elsewhere in the code is then reduced
> - But now the OS may be in the TCB
>
> [Google, US patent 9395993 B2, July 2016]
>
> [Koeberl et al., TrustLite: A security architecture for tiny embedded devices, *European Conference on Computer Systems*. ACM, 2014]

**Approfondimento.**

- I piccoli processori embedded (i microcontrollori) non hanno memoria virtuale, solo una *memory protection unit* (MPU) che dice quali regioni di memoria si possono leggere, scrivere o eseguire. La protezione execution-aware aggiunge una condizione: una regione è accessibile solo mentre il **program counter**, l'indirizzo dell'istruzione in esecuzione, sta dentro una data regione di codice. I dati allora appartengono al codice, non a un processo.
- *Esempio*: la regione con la chiave può essere letta solo dalle istruzioni del modulo di cifratura. Un buffer overflow altrove può ancora corrompere altri dati, ma ogni tentativo di leggere la chiave da altro codice viene rifiutato dall'hardware.
- *TrustLite* (Patrick Koeberl, Steffen Schulz, Ahmad-Reza Sadeghi e Vijay Varadharajan, EuroSys 2014) costruisce una *MPU execution-aware* di questo tipo per dispositivi embedded minuscoli. Sancus (Job Noorman e altri, USENIX Security 2013) è un progetto di ricerca simile, e TrustZone di ARM per i processori Cortex-M è un prodotto commerciale.
- Il brevetto della slide, US 9,395,993 B2, "Execution-aware memory protection", concesso nel luglio 2016, appartiene a Intel, non a Google, e i suoi inventori sono Koeberl e Schulz di TrustLite; la slide nomina presumibilmente Google Patents, dove lo si può leggere.
- *Il sistema operativo nella TCB*: le regole di protezione sono configurate da un qualche software. Se è il sistema operativo, come con una normale MPU, un sistema operativo compromesso può cambiarle, e il sistema operativo torna nella TCB; TrustLite lo evita con un loader sicuro che imposta le regole all'avvio, prima che giri il sistema operativo.

## Modelli di attaccante e riepilogo (pagine 48-50)

### Slide 48 · Different attacker models for software

> 1. I/O attacker
> 2. Malicious code attacker inside the application
>    - Java sandbox & SGX protect against this
> 3. The platform level attacker inside the platform ‘under’ the application
>    - Intel SGX also protects against this
>
> In all cases, the application itself *still* has to ensure it exposes only the right functionality, correctly & securely (eg. with all input validation in place)

![Lezione 23, pagina 48](L23_p48_1.webp "50% 954x233")

![Lezione 23, pagina 48 (2)](L23_p48_2.webp "31% 553x293")

![Lezione 23, pagina 48 (3)](L23_p48_3.webp "30% 544x354")

**Figura.** Accanto a ogni attaccante, una piccola immagine con la faccia di un diavolo. (1) Il diavolo manda "malicious input" a un riquadro "application" e riceve indietro "observable output" (due frecce rosse). (2) Dentro un riquadro "application", un "malicious component" con il diavolo scambia frecce rosse con un altro componente. (3) Il diavolo sta in un riquadro "OS" sotto il riquadro "application", e una freccia rossa sale dal sistema operativo dentro l'applicazione.

**Approfondimento.** I tre attaccanti, dalla posizione più debole alla più forte:

1. L'**I/O attacker** può solo mandare input e osservare output. È l'attaccante della maggior parte del corso: buffer overflow, format string, injection (Lezioni 3-9). Le difese sono la validazione dell'input e i linguaggi safe.
2. Il **malicious code attacker** ha del codice che gira dentro l'applicazione: un plugin, una libreria da un pacchetto compromesso, un'applet scaricata. Le difese sono il sandboxing a livello di linguaggio (slide 14-43), o le enclave che tengono i segreti lontano dal resto dell'applicazione.
3. Il **platform-level attacker** controlla ciò su cui gira l'applicazione, il sistema operativo o l'hypervisor: un kernel compromesso, o un fornitore cloud. Aiuta solo una protezione hardware come SGX, perché tutto ciò che sta sopra l'hardware può essere manipolato.

L'ultima frase enuncia il limite di ogni sandbox: limita i danni che un componente può fare, ma un componente fidato, un'enclave o un metodo che abilita un permesso, resta esposto all'I/O attacker attraverso la sua interfaccia, quindi deve comunque validare i suoi input ed essere privo di bug.

### Slide 49-50 · Recap

> (49)
>
> - Conventional OS access control
> - Language-level sandboxing in safe languages
>   - eg Java sandboxing using stackwalking
>   - Java VM in the TCB
> - Hardware-supported enclaves in unsafe languages
>   - eg Intel SGX enclaves
>   - underlying OS possibly not in the TCB
>
> (50)
>
> - Language-based sandboxing is a way to do access control within a application: *different access right for different parts of code*
>   - This reduces the TCB for some functionality
>   - This may allows us to limit code review to small part of the code
>   - This allows us to run code from many sources on the same VM and don’t trust all of them equally
> - Hardware-based sandboxing can also achieve this also for unsafe programming languages
>   - This has much smaller TCB: OS and VM are no longer in the TCB
>   - But less expressive & less flexible
>     - no stackwalking or rich set of permissions

**Figura (pagina 49).** Due parentesi graffe raggruppano i punti: il primo punto è seguito da una graffa con "access control *of* applications and *between* applications"; gli altri due sono abbracciati da una graffa alta con "access control *within* an application".

**Approfondimento.** La lezione in una tabella:

| Meccanismo | Che cosa separa | Chi lo fa rispettare | TCB | Flessibilità |
| --- | --- | --- | --- | --- |
| Controllo degli accessi del sistema operativo | processi (utenti) | kernel del sistema operativo | l'intero sistema operativo | grossolana: un insieme di diritti per processo |
| Sandboxing a livello di linguaggio | componenti in un processo | VM, con lo stack walking | VM, librerie della piattaforma e sistema operativo | fine: permessi, politiche, enable e disable |
| Enclave hardware | codice e dati dentro un processo | processore | processore e codice dell'enclave | un solo confine, nessun permesso |

- *Riduce la TCB per alcune funzionalità*: una funzione critica per la sicurezza dipende solo dal proprio componente e dal meccanismo che fa rispettare i confini, non da tutto il codice del processo.
- *Limita la code review*: i revisori possono concentrarsi sul codice che abilita i privilegi e sulle interfacce dei componenti fidati (slide 43), perché il codice non fidato non può fare danni, qualunque cosa contenga.
- *Codice da molte fonti*: una sola VM può eseguire componenti di origini diverse con diritti diversi, come dice la politica.
- In pratica i meccanismi si combinano. In Chrome, JavaScript è confinato dal linguaggio, che non ha puntatori; poiché i bug nel motore JavaScript rompono quel confinamento, ogni renderer è confinato anche dal sistema operativo (slide 13).
`;export{e as default};