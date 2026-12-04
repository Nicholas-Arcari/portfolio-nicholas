// src/config/ssa.js
// Le lezioni di Security in Software Applications (laurea magistrale,
// Sapienza), una riga ciascuna nell'elenco di
// /security-in-software-applications. Il testo di ogni lezione sta in
// src/pages/ssa/notes, in inglese e in italiano: <file>.en.md e <file>.it.md,
// nel formato di parseNotes.js. La Lezione 19 ha due mazzi di slide, quindi
// due pagine: la seconda ha `part: 2`.
//
// Per aggiungere una lezione: una voce qui, i suoi due file e le sue figure
// in public/images/ssa (build/ssa-import.js le prepara dalla bobina del
// corso). La build controlla che ci siano e che le due lingue abbiano la
// stessa struttura (build/ssa-notes.js).

export const SSA_LECTURES = [
  {
    n: 1,
    slug: 'lecture-1',
    file: 'lecture-01',
    title: { en: 'Course Introduction', it: 'Introduzione al corso' },
    description: {
      en: 'Why software is the weakest link in the security chain. The worms and famous vulnerabilities that made it visible, how the nature of attackers has changed, functionality against security, and why flaws and coding bugs become vulnerabilities. Then the vocabulary of the whole course: assets, threats, the CIA objectives, policies and mechanisms, countermeasures and the sources of software vulnerabilities.',
      it: 'Perché il software è l\'anello debole della catena della sicurezza. I worm e le vulnerabilità famose che l\'hanno reso evidente, come sono cambiati gli attaccanti, funzionalità contro sicurezza, e perché difetti di progetto ed errori di codice diventano vulnerabilità. Poi il vocabolario di tutto il corso: asset, minacce, gli obiettivi CIA, politiche e meccanismi, contromisure e le origini delle vulnerabilità del software.',
    },
  },
  {
    n: 2,
    slug: 'lecture-2',
    file: 'lecture-02',
    title: { en: 'Course Warm-up', it: 'Riscaldamento' },
    description: {
      en: 'The prerequisites, checked on short C and Java snippets that each hide a security bug. Ken Thompson\'s "Reflections on Trusting Trust" and the compiler backdoor. Then the basic definitions: computer system, security, bug, vulnerability, exploit and threat, countermeasures, and what software security is not: a myth, a black art, a set of features or someone else\'s problem.',
      it: 'I prerequisiti, verificati su brevi pezzi di codice C e Java che nascondono ciascuno un bug di sicurezza. "Reflections on Trusting Trust" di Ken Thompson e la backdoor nel compilatore. Poi le definizioni di base: sistema informatico, sicurezza, bug, vulnerabilità, exploit e minaccia, contromisure, e che cosa non è la sicurezza del software: un mito, un\'arte oscura, un insieme di funzioni o un problema di altri.',
    },
  },
  {
    n: 3,
    slug: 'lecture-3',
    file: 'lecture-03',
    title: { en: 'Buffer Overflow', it: 'Buffer overflow' },
    description: {
      en: 'The buffer overflow, historically the number-one software vulnerability: why C and C++ allow it, how the process memory layout and the call stack make it exploitable, and a long series of "spot the defect" snippets, from gets and strcpy to integer overflows and hand-written parsing loops, each with its bug and its fix. Then format strings and the run-time and development-time countermeasures.',
      it: 'Il buffer overflow, storicamente la vulnerabilità del software numero uno: perché C e C++ lo permettono, come la disposizione della memoria del processo e lo stack delle chiamate lo rendono sfruttabile, e una lunga serie di esercizi "spot the defect", da gets e strcpy agli integer overflow e ai cicli di parsing scritti a mano, ognuno con il suo bug e la sua correzione. Poi le format string e le contromisure a tempo di esecuzione e di sviluppo.',
    },
  },
  {
    n: 4,
    slug: 'lecture-4',
    file: 'lecture-04',
    title: { en: 'Format Strings', it: 'Format string' },
    description: {
      en: 'Format string vulnerabilities: why passing attacker-controlled data as the format argument of printf lets an attacker read the stack and, with %n, write anywhere in memory. The unsafe functions, the cfingerd 1.4.3 root compromise, and how to prevent the bug. Then code injection in general: shell metacharacters, command separation and backticks, and input cleansing with black lists and white lists.',
      it: 'Le vulnerabilità di format string: perché passare dati dell\'attaccante come formato di printf gli permette di leggere lo stack e, con %n, di scrivere ovunque in memoria. Le funzioni pericolose, la compromissione di root di cfingerd 1.4.3 e come prevenire il bug. Poi la code injection in generale: metacaratteri della shell, separazione dei comandi e backtick, e la pulizia dell\'input con black list e white list.',
    },
  },
  {
    n: 5,
    slug: 'lecture-5',
    file: 'lecture-05',
    title: { en: 'Input Validation', it: 'Validazione dell\'input' },
    description: {
      en: 'Input validation as the theme behind nearly every attack of the course. Command injection in a CGI script and in a C program, SQL injection on a login form with the prepared-statement fix, stored procedures and the variations of the attack, file name injection and directory traversal. Then the general principles of validation, the 19 Deadly Sins and the classifications of software security errors.',
      it: 'La validazione dell\'input come tema comune a quasi tutti gli attacchi del corso. La command injection in uno script CGI e in un programma C, la SQL injection su un modulo di login con la correzione dei prepared statement, le stored procedure e le varianti dell\'attacco, la file name injection e il directory traversal. Poi i principi generali della validazione, i 19 Deadly Sins e le classificazioni degli errori di sicurezza del software.',
    },
  },
  {
    n: 6,
    slug: 'lecture-6',
    file: 'lecture-06',
    title: { en: 'Approaches and Tools for Code Analysis', it: 'Approcci e strumenti per l\'analisi del codice' },
    description: {
      en: 'The tools for finding security defects. Static, dynamic and hybrid analysis, and the measures used to judge a tool: true and false positives and negatives, precision, recall and the ROC curve. Static approaches from manual review to type checkers, text scanners and taint propagation; fuzzing and its oracles; concolic testing and penetration testing; and why a fool with a tool is still a fool.',
      it: 'Gli strumenti per trovare i difetti di sicurezza. Analisi statica, dinamica e ibrida, e le misure con cui si giudica uno strumento: veri e falsi positivi e negativi, precision, recall e curva ROC. Gli approcci statici, dalla revisione manuale ai type checker, agli scanner testuali e alla taint propagation; il fuzzing e i suoi oracoli; il testing concolico e il penetration testing; e perché uno sciocco con uno strumento resta uno sciocco.',
    },
  },
  {
    n: 7,
    slug: 'lecture-7',
    file: 'lecture-07',
    title: { en: 'Program Analysis', it: 'Analisi dei programmi' },
    description: {
      en: 'What program analysis is and what it is used for, and why a static analysis that answers questions about all executions must give something up. Abstract interpretation builds analyses that are sound by construction: an abstract domain, abstraction and concretization functions, lattices, abstract transformers and a fixed-point computation over the control-flow graph, all worked out on a sign analysis.',
      it: 'Che cos\'è l\'analisi dei programmi e a che cosa serve, e perché un\'analisi statica che risponde a domande su tutte le esecuzioni deve rinunciare a qualcosa. L\'interpretazione astratta costruisce analisi corrette per costruzione: un dominio astratto, funzioni di astrazione e di concretizzazione, reticoli, trasformatori astratti e un calcolo di punto fisso sul grafo di controllo, il tutto svolto su un\'analisi dei segni.',
    },
  },
  {
    n: 8,
    slug: 'lecture-8',
    file: 'lecture-08',
    title: { en: 'Buffer Overflow Defences', it: 'Difese dal buffer overflow' },
    description: {
      en: 'The defences against buffer overflows, grouped by who applies them: engineering practices, find-and-patch methods, safer languages and libraries, static and dynamic analysis, compiler tools and operating system protections, each with its pros and cons. Then StackGuard, stack canaries and how they are bypassed, the integer issues that turn length checks into overflows, and why Java is not immune.',
      it: 'Le difese dal buffer overflow, raggruppate per chi le applica: pratiche di ingegneria, metodi find-and-patch, linguaggi e librerie più sicuri, analisi statica e dinamica, strumenti del compilatore e protezioni del sistema operativo, ognuna con pregi e difetti. Poi StackGuard, i canary sullo stack e come si aggirano, i problemi aritmetici che trasformano i controlli di lunghezza in overflow, e perché Java non è immune.',
    },
  },
  {
    n: 9,
    slug: 'lecture-9',
    file: 'lecture-09',
    title: { en: 'SQL Injection and IDS', it: 'SQL injection e IDS' },
    description: {
      en: 'A deeper look at SQL injection. A refresher on SQL, its tables, DML and DDL, then how injection works in a login query and through strings. The evasion techniques that defeat signature-based input validation and intrusion detection systems, the characters that matter for SQL injection, and the defences, ending with parameterized queries.',
      it: 'La SQL injection più da vicino. Un ripasso di SQL, delle sue tabelle, di DML e DDL, poi come funziona l\'injection in una query di login e attraverso le stringhe. Le tecniche di evasione che aggirano la validazione dell\'input basata su firme e i sistemi di rilevamento delle intrusioni, i caratteri che contano per la SQL injection e le difese, fino alle query parametrizzate.',
    },
  },
  {
    n: 10,
    slug: 'lecture-10',
    file: 'lecture-10',
    title: { en: 'Design Principles', it: 'Principi di progettazione' },
    description: {
      en: 'The principles of secure design, each with examples and counterexamples, several of them in code: secure the weakest link, defence in depth, least privilege, compartmentalization, a small attack surface, secure defaults, failing securely, privacy, the difficulty of keeping secrets, community resources, psychological acceptability, keeping data and code apart, clear responsibilities, explicit assumptions and reluctance to trust.',
      it: 'I principi della progettazione sicura, ognuno con esempi e controesempi, diversi in codice: proteggere l\'anello più debole, difesa in profondità, privilegio minimo, compartimentazione, una superficie d\'attacco piccola, impostazioni predefinite sicure, fallire in modo sicuro, privacy, la difficoltà di tenere i segreti, risorse della comunità, accettabilità psicologica, dati e codice separati, responsabilità chiare, ipotesi esplicite e diffidenza.',
    },
  },
  {
    n: 11,
    slug: 'lecture-11',
    file: 'lecture-11',
    title: { en: 'Race Conditions', it: 'Race condition' },
    description: {
      en: 'Concurrency bugs as a security problem: what a race condition needs, the window of vulnerability between a check and an action, and how to close it with atomic code (Java synchronized, locks). More races in file permissions, databases and bank accounts, then TOCTOU (Time-Of-Check to Time-Of-Use) flaws on file systems: the setuid mkdir attack, access and open, and symbolic links.',
      it: 'I bug di concorrenza come problema di sicurezza: che cosa serve per una race condition, la finestra di vulnerabilità fra un controllo e un\'azione, e come chiuderla con codice atomico (synchronized di Java, lock). Altre race su permessi dei file, database e conti bancari, poi i difetti TOCTOU (Time-Of-Check to Time-Of-Use) sui file system: l\'attacco a mkdir con setuid, access e open, e i link simbolici.',
    },
  },
  {
    n: 12,
    slug: 'lecture-12',
    file: 'lecture-12',
    title: { en: 'Secure Software Design', it: 'Progettazione del software sicuro' },
    description: {
      en: 'Secure design made formal: what design is according to ISO/IEC 12207, the eight design principles of Saltzer and Schroeder (1975), the catalogue of NIST SP 800-160, and threat and attack modelling: attacker-centric, design-centric and asset-centric analysis, Microsoft STRIDE and the attack trees of CERT.',
      it: 'La progettazione sicura resa formale: che cos\'è la progettazione secondo ISO/IEC 12207, gli otto principi di progettazione di Saltzer e Schroeder (1975), il catalogo di NIST SP 800-160, e la modellazione delle minacce e degli attacchi: analisi centrate sull\'attaccante, sul progetto e sugli asset, STRIDE di Microsoft e gli attack tree del CERT.',
    },
  },
  {
    n: 13,
    slug: 'lecture-13',
    file: 'lecture-13',
    title: { en: 'Security Engineering for Software', it: 'Ingegneria della sicurezza del software' },
    description: {
      en: 'How to build security into the whole development process instead of adding it at the end. The traditional life cycle against the Secure Development Lifecycle (SDL), the security activities of each phase from requirements to response, and Microsoft\'s SDL as a case study: the SD³+C paradigm, the Final Security Review and the measured results.',
      it: 'Come costruire la sicurezza dentro tutto il processo di sviluppo invece di aggiungerla alla fine. Il ciclo di vita tradizionale a confronto con il Secure Development Lifecycle (SDL), le attività di sicurezza di ogni fase, dai requisiti alla risposta, e l\'SDL di Microsoft come caso di studio: il paradigma SD³+C, la Final Security Review e i risultati misurati.',
    },
  },
  {
    n: 14,
    slug: 'lecture-14',
    file: 'lecture-14',
    title: { en: 'Secure Software Development Models and Methods', it: 'Modelli e metodi di sviluppo del software sicuro' },
    description: {
      en: 'The process models used to define, assess and improve secure development across an organisation: capability and maturity, the four focus areas of a secure SDLC, the Capability Maturity Models (CMMI, iCMM, Trusted CMM) and the SSE-CMM (ISO/IEC 21827) with its process areas, practices and capability levels, how it is used, the safety and security additions to CMMI and iCMM, and TSP-Secure.',
      it: 'I modelli di processo con cui un\'organizzazione definisce, valuta e migliora lo sviluppo sicuro: capacità e maturità, le quattro aree di un SDLC sicuro, i Capability Maturity Model (CMMI, iCMM, Trusted CMM) e l\'SSE-CMM (ISO/IEC 21827) con le sue aree di processo, pratiche e livelli di capacità, come si usa, le aggiunte di safety e security a CMMI e iCMM, e TSP-Secure.',
    },
  },
  {
    n: 15,
    slug: 'lecture-15',
    file: 'lecture-15',
    title: { en: 'Building Security In', it: 'Building Security In' },
    description: {
      en: 'Gary McGraw\'s approach to software security: the trinity of trouble (connectivity, extensibility, complexity), bugs against flaws, and the three pillars: risk management with the five stages of the Risk Management Framework, the seven touchpoints and knowledge. Then the main touchpoints in detail: code review with static analysis, architectural risk analysis, penetration testing, risk-based security testing and abuse cases.',
      it: 'L\'approccio di Gary McGraw alla sicurezza del software: la trinity of trouble (connettività, estensibilità, complessità), bug contro flaw, e i tre pilastri: la gestione del rischio con le cinque fasi del Risk Management Framework, i sette touchpoint e la conoscenza. Poi i touchpoint principali nel dettaglio: code review con l\'analisi statica, analisi del rischio architetturale, penetration testing, test di sicurezza basati sul rischio e abuse case.',
    },
  },
  {
    n: 16,
    slug: 'lecture-16',
    file: 'lecture-16',
    title: { en: 'Smart Contracts: a Crash Course', it: 'Smart contract: un corso lampo' },
    description: {
      en: 'Blockchains and smart contracts, starting from the notarization of a contract: a trusted notary, a central notary service and its problems, then decentralization. What a blockchain is and its properties, proof-of-work and proof-of-stake, how Ethereum smart contracts are deployed and executed, with a token and a notary contract, and gas. Smart contracts are code that handles money, as the DAO attack showed.',
      it: 'Blockchain e smart contract, partendo dalla notarizzazione di un contratto: un notaio di fiducia, un servizio notarile centrale e i suoi problemi, poi la decentralizzazione. Che cos\'è una blockchain e le sue proprietà, proof-of-work e proof-of-stake, come si pubblicano ed eseguono gli smart contract di Ethereum, con un contratto per un token e uno per il notaio, e il gas. Gli smart contract sono codice che maneggia denaro, come ha mostrato l\'attacco a The DAO.',
    },
  },
  {
    n: 17,
    slug: 'lecture-17',
    file: 'lecture-17',
    title: { en: 'Re-entrancy Attack', it: 'L\'attacco di re-entrancy' },
    description: {
      en: 'The best-known vulnerability of smart contracts. A contract that sends ether before updating its own state can be called back by the recipient, whose fallback function re-enters it and drains it: the bug behind the DAO attack of 2016. A vulnerable Solidity contract, the attacker\'s contract, the attack step by step, the two defences, and the consequences, from the Ethereum hard fork to the hacks of 2020 and 2021.',
      it: 'La vulnerabilità più nota degli smart contract. Un contratto che invia ether prima di aggiornare il proprio stato può essere richiamato dal destinatario, la cui funzione di fallback vi rientra e lo svuota: il bug dietro l\'attacco a The DAO del 2016. Un contratto Solidity vulnerabile, il contratto dell\'attaccante, l\'attacco passo per passo, le due difese e le conseguenze, dall\'hard fork di Ethereum agli attacchi del 2020 e del 2021.',
    },
  },
  {
    n: 18,
    slug: 'lecture-18',
    file: 'lecture-18',
    title: { en: 'Introduction to Solidity', it: 'Introduzione a Solidity' },
    description: {
      en: 'Smart contract programming in Solidity, the main language of Ethereum, from the Decentralized Finance course of Berkeley. Contracts as objects on the blockchain, through a domain-name registry; types, mappings, constructors, visibility and mutability modifiers, events, calls and the native currency; the Dutch auction of CryptoKitties; gas; Szabo\'s smart contracts against legal ones; ERC-20 and ERC-721 tokens.',
      it: 'La programmazione degli smart contract in Solidity, il linguaggio principale di Ethereum, dal corso Decentralized Finance di Berkeley. I contratti come oggetti sulla blockchain, con un registro di nomi di dominio; tipi, mapping, costruttori, modificatori di visibilità e di mutabilità, eventi, chiamate e valuta nativa; l\'asta olandese di CryptoKitties; il gas; gli smart contract di Szabo a confronto con quelli legali; i token ERC-20 ed ERC-721.',
    },
  },
  {
    n: 19,
    slug: 'lecture-19',
    file: 'lecture-19',
    title: { en: 'Language-Based Security', it: 'Sicurezza basata sul linguaggio' },
    description: {
      en: 'Security from the side of the programming language: what a language can guarantee by itself and what it can only make easier. Safety against security, why the abstractions of a language protect only as long as they cannot be broken, and the three kinds of safety: memory safety, type safety (with type confusion and how soundness is checked) and thread safety (data races, the Java memory model, aliasing).',
      it: 'La sicurezza dal lato del linguaggio di programmazione: che cosa può garantire un linguaggio da solo e che cosa può solo rendere più facile. Safety contro security, perché le astrazioni di un linguaggio proteggono solo finché non si possono rompere, e i tre tipi di safety: memory safety, type safety (con la type confusion e come se ne verifica la correttezza) e thread safety (data race, il modello di memoria di Java, aliasing).',
    },
  },
  {
    n: 19,
    part: 2,
    slug: 'lecture-19-part-2',
    file: 'lecture-19-2',
    title: { en: 'Language-Based Security: Overview of Types', it: 'Sicurezza basata sul linguaggio: i tipi' },
    description: {
      en: 'Type safety made precise. Types in C, why compilers need them, the bad programs they reject, and why C is typed but not type-safe; untyped, weakly and strongly typed languages. Then Mini-C, a tiny strongly typed language with a formal operational semantics and a type system, a complete typing derivation for the factorial program, and the type-safety theorem.',
      it: 'La type safety resa precisa. I tipi in C, perché servono ai compilatori, i programmi sbagliati che scartano, e perché il C ha i tipi ma non è type-safe; linguaggi senza tipi, debolmente e fortemente tipati. Poi Mini-C, un piccolo linguaggio fortemente tipato con una semantica operazionale formale e un sistema di tipi, una derivazione di tipo completa per il programma del fattoriale e il teorema di type safety.',
    },
  },
  {
    n: 20,
    slug: 'lecture-20',
    file: 'lecture-20',
    title: { en: 'Information Flow', it: 'Flusso dell\'informazione' },
    description: {
      en: 'Security requirements about where data may go, not about who may access it. Confidentiality and integrity as flow properties, explicit and implicit flows, covert channels (termination, timing, exceptions), a type system for information flow over a lattice of security levels, non-interference and its variants, Bell-LaPadula, declassification, and information flow in practice: Jif, taint analysis and Perl\'s taint mode.',
      it: 'Requisiti di sicurezza su dove possono andare i dati, non su chi può accedervi. Confidenzialità e integrità come proprietà di flusso, flussi espliciti e impliciti, canali nascosti (terminazione, tempi, eccezioni), un sistema di tipi per il flusso dell\'informazione su un reticolo di livelli di sicurezza, la non interferenza e le sue varianti, Bell-LaPadula, la declassificazione, e il flusso dell\'informazione in pratica: Jif, taint analysis e il taint mode di Perl.',
    },
  },
  {
    n: 21,
    slug: 'lecture-21',
    file: 'lecture-21',
    title: { en: 'Java Programming Rules', it: 'Regole di programmazione Java' },
    description: {
      en: 'What the Java programmer must still do on a platform that is memory-safe and strongly typed: a class can be attacked by other code running in the same virtual machine. The secure programming guidelines, each with the attack it prevents: no public fields and no trust in packages, minimal visibility and the reflection loophole, final classes, no mutable objects shared with untrusted code, no inner classes, no cloning, no serialisation.',
      it: 'Che cosa deve ancora fare chi programma in Java su una piattaforma con memory safety e tipi forti: una classe può essere attaccata da altro codice che gira nella stessa macchina virtuale. Le linee guida di programmazione sicura, ognuna con l\'attacco che previene: niente campi pubblici e nessuna fiducia nei package, visibilità minima e la scappatoia della reflection, classi final, nessun oggetto mutabile condiviso con codice non fidato, niente inner class, niente clonazione, niente serializzazione.',
    },
  },
  {
    n: 22,
    slug: 'lecture-22',
    file: 'lecture-22',
    title: { en: 'Aliasing', it: 'Aliasing' },
    description: {
      en: 'Several references to the same object: useful, but dangerous, because code outside an object can change its internal representation through an alias (representation exposure), as in the getSigners flaw of JDK 1.1.1. Two remedies from language-based security: alias control type systems (rep fields, ownership, universes, confined types) and immutability, with its subtleties: final fields, threads and constructors that leak this.',
      it: 'Più riferimenti allo stesso oggetto: utili, ma pericolosi, perché codice esterno a un oggetto può cambiarne la rappresentazione interna attraverso un alias (representation exposure), come nel difetto di getSigners del JDK 1.1.1. Due rimedi dalla sicurezza basata sul linguaggio: sistemi di tipi per il controllo degli alias (campi rep, ownership, universe, tipi confinati) e l\'immutabilità, con le sue sottigliezze: campi final, thread e costruttori che lasciano sfuggire this.',
    },
  },
  {
    n: 23,
    slug: 'lecture-23',
    file: 'lecture-23',
    title: { en: 'Sandboxing', it: 'Sandboxing' },
    description: {
      en: 'Limiting at run time what each part of a system may do. Compartmentalisation, classic OS access control and why it is not enough: a huge TCB, complex policies, no control inside a process. Code-based access control in Java and .NET (protection domains, permissions, policy files) enforced by stack walking, with its modifiers and a TOCTOU pitfall. Then hardware sandboxing for unsafe languages: secure enclaves, Intel SGX and execution-aware memory protection.',
      it: 'Limitare a tempo di esecuzione ciò che ogni parte di un sistema può fare. La compartimentazione, il controllo degli accessi classico del sistema operativo e perché non basta: una TCB enorme, politiche complesse, nessun controllo dentro un processo. Il controllo degli accessi basato sul codice di Java e .NET (domini di protezione, permessi, policy file) applicato dallo stack walking, con i suoi modificatori e una trappola TOCTOU. Poi la sandbox hardware per i linguaggi unsafe: enclave sicure, Intel SGX e la protezione della memoria execution-aware.',
    },
  },
  {
    n: 24,
    slug: 'lecture-24',
    file: 'lecture-24',
    title: { en: 'Testing', it: 'Testing' },
    description: {
      en: 'How the testing that every project already pays for can serve security. Eight kinds of testing, roughly in the order of development, each with what it can catch: scenario testing with abuse and misuse cases, specification testing, in-line testing with assertions and its costs, unit testing, human interaction testing, integration testing, acceptance testing, and final testing of the whole program with random or grammar-generated input, where fuzzing comes from.',
      it: 'Come il testing che ogni progetto già paga può servire alla sicurezza. Otto tipi di test, più o meno nell\'ordine dello sviluppo, ognuno con ciò che può scoprire: test di scenario con abuse case e misuse case, test della specifica, test in linea con le asserzioni e i loro costi, test di unità, test dell\'interazione umana, test di integrazione, test di accettazione e test finale dell\'intero programma con input casuali o generati da una grammatica, da cui nasce il fuzzing.',
    },
  },
  {
    n: 25,
    slug: 'lecture-25',
    file: 'lecture-25',
    title: { en: 'Fuzzy Testing', it: 'Fuzzy testing' },
    description: {
      en: 'Generating test inputs automatically and watching for failures. Test suites, oracles and code coverage, why security testing needs negative test cases (the goto fail bug), and fuzzing: from random inputs to mutation-based and generation-based fuzzing of file formats and protocols, whitebox fuzzing with symbolic execution and SMT solvers as in Microsoft\'s SAGE, and evolutionary fuzzing guided by coverage as in afl.',
      it: 'Generare automaticamente gli input di test e osservare i fallimenti. Test suite, oracoli e copertura del codice, perché il testing di sicurezza ha bisogno di casi di test negativi (il bug goto fail), e il fuzzing: dagli input casuali al fuzzing basato su mutazioni e su generazione per formati di file e protocolli, il fuzzing whitebox con esecuzione simbolica e solver SMT come in SAGE di Microsoft, e il fuzzing evolutivo guidato dalla copertura come in afl.',
    },
  },
  {
    n: 26,
    slug: 'lecture-26',
    file: 'lecture-26',
    title: { en: 'Program Verification', it: 'Verifica dei programmi' },
    description: {
      en: 'Proving that a program satisfies a property in all its executions, not only in those a test tries. What verification needs (a formal semantics, a specification language, a program logic and a tool), assertions, pre- and postconditions and loop invariants, why loops, the heap and concurrency make it hard, verification condition generation, JML for Java, and verifying the verifiers: a formal semantics of the JVM in the Coq theorem prover.',
      it: 'Dimostrare che un programma soddisfa una proprietà in tutte le sue esecuzioni, non solo in quelle che un test prova. Che cosa serve alla verifica (una semantica formale, un linguaggio di specifica, una logica dei programmi e uno strumento), asserzioni, precondizioni, postcondizioni e invarianti di ciclo, perché cicli, heap e concorrenza la rendono difficile, la generazione delle condizioni di verifica, JML per Java, e la verifica dei verificatori: una semantica formale della JVM nel dimostratore Coq.',
    },
  },
];
