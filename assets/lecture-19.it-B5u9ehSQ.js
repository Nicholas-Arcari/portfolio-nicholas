var e=`## La replicazione attiva

### Come funziona la replicazione attiva?

La lezione precedente ha descritto la replicazione passiva, o primary-backup: un solo processo, il primary, parla con i client e gestisce la replicazione, mentre i backup si limitano ad attendere i suoi aggiornamenti. La **replicazione attiva** è la tecnica opposta:

- non c'è un coordinatore: tutte le repliche hanno lo stesso ruolo;
- ogni replica è **deterministica**: se due repliche partono dallo stesso stato e ricevono lo stesso input, producono lo stesso output, quindi lo stato a cui una replica arriva dipende solo dallo stato di partenza e dai comandi che applica.

Ne segue che, se ogni replica esegue la stessa lista di comandi, i client ricevono la stessa risposta da tutte le repliche che non sono guaste. Un'operazione non deterministica, per esempio una che restituisce un numero casuale, non si può usare così com'è: due repliche estrarrebbero due numeri diversi, e i loro stati divergerebbero.

La lista dei comandi è la stessa ovunque grazie a un **total order broadcast** (lezione 17). Ogni replica ha un modulo di total order broadcast, e lo ha anche ogni client: il client consegna la sua operazione al proprio modulo, che la invia in broadcast; ogni replica consegna le operazioni nello stesso ordine, le applica e arriva allo stesso stato.

![A sinistra un riquadro grigio con la scritta Client sopra un riquadro arancione con la scritta Object Software; da questo scende una freccia con la scritta Op verso un riquadro arancione con la scritta TOB. A destra tre repliche, ognuna fatta di un cerchio grigio con il nome di un processo, P1, P2 o Pn, di un riquadro arancione sotto di esso con la scritta Replica 1, Replica 2 o Replica 3, e più sotto di un riquadro arancione con la scritta TOB, da cui una freccia con la scritta Op sale verso la replica.](l19-active)
La replicazione attiva nelle slide. Il client consegna l'operazione Op al suo modulo di total order broadcast (TOB), e ogni replica riceve Op dal proprio modulo. La slide chiama i processi P1, P2 e Pn, e le repliche Replica 1, 2 e 3: la terza replica è quella sull'ultimo processo, $p_n$.

### Perché il total order broadcast rende l'oggetto linearizzabile?

La linearizzabilità richiede le tre condizioni della lezione precedente, che le slide ripetono per la replicazione attiva:

- **Atomicity**: se una replica esegue un'invocazione, tutte le repliche corrette eseguono la stessa invocazione.
- **Ordering**: tutte le repliche corrette eseguono due invocazioni qualsiasi nello stesso ordine.
- **Blocking operations**: quando il client vede la risposta, la sua operazione è stata eseguita in modo definitivo (committed).

Un total order broadcast dà le prime due. Per la proprietà di agreement, se una replica consegna un comando, ogni replica corretta lo consegna; per la proprietà di total order, se una replica vede il comando in una certa posizione della sua sequenza, tutti lo vedono in quella posizione. Le slide sottolineano che il total order broadcast deve includere i client: un client esegue lo stesso algoritmo delle repliche, ed è uno dei processi del broadcast.

### Quando il client considera conclusa la sua operazione?

Per la terza condizione le repliche rispondono al client. Si prendano tre repliche e un client che invia in broadcast il comando "append 1" su una lista. Appena una replica consegna il comando, aggiunge 1 alla propria copia locale della lista e risponde subito al client. Il client prende la **prima risposta** che riceve, e non attende le altre.

Della prima risposta ci si può fidare se il total order broadcast è uniforme. Si supponga che la replica 1 sia la più veloce: la sua lista è $[3, 2]$, consegna "append 1", arriva a $[3, 2, 1]$ e risponde. In quel momento la replica 2 può avere ancora $[3]$, ma consegnerà "append 2" e poi "append 1", nello stesso ordine, arriverà a $[3, 2, 1]$ e manderà la stessa risposta. Con un total order broadcast uniforme come l'algoritmo della lezione 17 costruito sul consenso uniforme, questo vale anche se la replica 1 va in crash subito dopo aver risposto: ciò che un processo consegna prima del crash è un prefisso della sequenza consegnata dai processi corretti. Con un broadcast non uniforme una replica potrebbe consegnare in un ordine che nessun processo corretto segue, e poi andare in crash, come nell'esecuzione della lezione 17 in cui $p_1$ consegna $m_1$ prima di $m_2$ mentre gli altri consegnano $m_2$ prima di $m_1$: il client si fiderebbe di uno stato a cui l'oggetto non arriva mai.

### Che cosa succede quando una replica va in crash?

Niente: la replicazione attiva non richiede azioni di recupero quando una replica si guasta. Con tre repliche, se la replica 3 va in crash le altre due proseguono. Il crash è gestito dentro il total order broadcast, che funziona anche se alcuni processi si guastano, e nemmeno il client ne risente, perché prende la prima risposta.

Nel primary-backup, invece, il crash del primary fa attendere il client: bisogna eleggere un nuovo primary, questo deve allineare i backup, e solo allora può rispondere.

### Quali sono i punti di forza e le debolezze della replicazione attiva?

Punti di forza:

- **I crash sono gestiti direttamente nel protocollo di total order broadcast.**
- **Si può adattare per tollerare repliche bizantine**, che non si limitano ad andare in crash ma si comportano in modo arbitrario. La slide dice fino a $n/3 - 1$; la condizione usuale è che siano meno di un terzo delle repliche, $f < n/3$, cioè $n \\geq 3f + 1$ (lezione 1), che per $n$ multiplo di 3 dà esattamente $f \\leq n/3 - 1$. La lezione non mostra come.
- **I client non devono attendere se avviene un crash.**

Debolezze:

- **Le operazioni non deterministiche sono difficili da implementare.** Un'operazione che ottiene un numero casuale è possibile solo con tecniche che producono la stessa casualità su ogni replica, e sono complesse.
- **Il total order broadcast è costoso, soprattutto con molti client.** Con 100 repliche e 1000 client il broadcast gira su un sistema di 1100 processi, perché i client vi partecipano. Un algoritmo i cui messaggi crescono come $n^2$ ne invierebbe più di un milione, perché $1100^2$ fa 1.210.000. Per questo la replicazione attiva si usa solo con pochi client e poche repliche, per esempio tre o quattro client e tre repliche.
- **L'insieme dei client deve essere fisso**, cosa che un servizio pubblico non può garantire. La prossima domanda spiega perché.
- **Le letture non possono essere locali.** Nel primary-backup una lettura è servita direttamente dal primary; nella replicazione attiva deve passare dal total order broadcast, come spiegato più avanti.

### Perché un insieme di client che cambia nel tempo è un problema?

Si supponga che la lista sia un servizio pubblico: le repliche sono tre, ma chiunque nel mondo può accendere un computer e iniziare a usare la lista. L'insieme dei client non è fisso: oggi ci sono 10 client, fra due giorni 100, poi 1000, poi altri cinque, e nessuno può prevedere quanti ne arriveranno.

Gli algoritmi di total order broadcast del corso funzionano su un sistema fisso: la dimensione $n$ è nota, e lo sono anche le identità dei processi, come nel test $\\mathit{Crashed} \\cup \\mathit{Acks} = \\Pi$ della lezione precedente. Nella replicazione attiva il sistema è formato dai client più le repliche, e questo crea due problemi:

- il numero di messaggi del broadcast dipende anche dai client, non solo dalle repliche;
- $n$ diventa una funzione del tempo, e l'insieme $\\Pi$ non è noto, quindi gli algoritmi non si possono usare così come sono. Le repliche, invece, possono solo diminuire, quando una di esse si guasta: nessun sistema del corso permette a nuovi processi di entrare.

Il primary-backup non ha questo problema. Il suo sistema è formato solo dal primary e dai backup, che sono fissi; a un nuovo client basta una comunicazione punto a punto con il primary, per esempio su TCP/IP, e non partecipa alla replicazione.

I sistemi la cui dimensione cambia si chiamano **sistemi dinamici**, e l'arrivo e la partenza dei processi si chiama **churn**. Il churn è tipico dei sistemi peer-to-peer, in cui i processi si svegliano, partecipano alla rete per un po' e se ne vanno. Gli algoritmi del corso vanno adattati pesantemente per funzionare con il churn, e serve anche un limite al churn, per esempio al più tre client che entrano ogni ora: perfino i registri, che sono oggetti semplici, diventano molto più difficili. Alla Sapienza Silvia Bonomi ha lavorato molto sui registri in presenza di churn.

### Perché le letture non possono essere servite localmente?

Nel primary-backup il primary risponde subito a una lettura: ha sempre lo stato più recente dell'oggetto, e non deve contattare nessuno. Nella replicazione attiva un client non può leggere la copia di una sola replica.

Si prendano tre repliche che all'istante $t$ hanno tre liste diverse, e sono tutte corrette: la replica 1 ha $[2, 3]$, la replica 2 ha $[2]$ e la replica 3 ha la lista vuota. Sono diverse perché il total order broadcast non ha ancora consegnato tutto ovunque: più tardi la replica 2 consegnerà l'append di 3, e la replica 3 l'append di 2 e poi quello di 3. Un client che all'istante $t$ vuole l'elemento in posizione 1 ottiene 3 dalla replica 1, mentre la replica 2 e la replica 3 non hanno alcun elemento in quella posizione: la risposta dipende dalla replica a cui si chiede.

La lettura va quindi inviata in broadcast come ogni altro comando. Se il total order broadcast consegna "append 2", "append 3" e poi "read 1", ogni replica esegue la lettura dopo i due append, e ogni replica restituisce 3. Nella replicazione attiva ogni lettura costa un total order broadcast, con i suoi messaggi e il suo ritardo, mentre nel primary-backup non costa nulla.

## Oggetti replicati e consenso

### Serve il consenso per replicare un oggetto?

Le slide riassumono le due lezioni sulla replicazione in tre punti.

- **Un oggetto generico replicato, che è deterministico, richiede il consenso** per essere implementato con semantica linearizzabile. La replicazione attiva ne ha bisogno per costruire il total order broadcast; il primary-backup lo risolve dietro le quinte, visto che la lezione precedente ha mostrato che una lista risolve il consenso.
- **Il consenso è sufficiente per implementare qualunque oggetto generico replicato.** Basta già una lista append-only, perché dà un ordine totale delle operazioni. Le blockchain sono, nella maggior parte dei casi, liste append-only: ciò che mantengono è un log di transazioni, a cui le transazioni si possono solo aggiungere, e un log del genere basta per costruire qualunque oggetto distribuito.
- **Il consenso non è necessario per tutti gli oggetti.** Alcuni oggetti speciali si possono implementare con semantica linearizzabile dove il consenso è impossibile: il registro atomico (Read-Impose Write-Majority, lezione 13, funziona in un sistema asincrono con una maggioranza di processi corretti), l'insieme atomico, e alcuni tipi speciali di contatori.

La replicazione non è nel libro principale del corso: le slide bastano. Una trattazione più compatta è nell'articolo di Rachid Guerraoui e André Schiper, "Fault-Tolerance by Replication in Distributed Systems" (Ada-Europe 1996).

## Raft: obiettivo, modello e struttura

### Che cos'è Raft, e perché è stato progettato?

**Raft** è un algoritmo per macchine a stati replicate che segue l'approccio primary-backup, ma in un sistema sincrono prima o poi: un sistema i cui ritardi possono salire sopra il limite di sincronia e tornare sotto, fino a un istante dopo il quale restano sotto per sempre (lezione 3). Funziona con le stesse ipotesi di Paxos (lezione 15): sincronia prima o poi e una maggioranza di processi corretti. Servono entrambe. Senza la sincronia prima o poi il consenso è impossibile (FLP), e in un sistema sincrono prima o poi nessun algoritmo di consenso funziona se una maggioranza dei processi non è corretta; la lezione non mostra la dimostrazione.

Raft è stato progettato da Diego Ongaro e John Ousterhout, alla Stanford University, e pubblicato nel 2014. Algoritmi per macchine a stati replicate erano già noti, ma erano complessi, e l'obiettivo di Raft era essere **facile da capire**. Per questo la lezione usa le slide originali degli autori, fatte anch'esse per essere facili da capire, con l'aggiunta di qualche frase. Il sito del corso rimanda anche a una videolezione in cui John Ousterhout spiega Raft.

### Che cos'è un log replicato?

L'obiettivo di Raft è un **log replicato**. Un log è una lista append-only di comandi. Ogni server ha una copia dell'oggetto, un log e un modulo di consenso, che è Raft: il modulo di consenso mantiene i log consistenti, cioè fa sì che la posizione 2 del log del server 1 contenga lo stesso comando della posizione 2 del log del server 2, e così via. Nell'esempio delle slide i comandi sono istruzioni assembly, come \`add\`, \`jmp\`, \`mov\` e \`shl\`: l'oggetto è un processore distribuito.

I comandi del log sono eseguiti, in ordine, da una **macchina a stati**: qualcosa che ha uno stato, a cui si applica un comando per arrivare a un nuovo stato. Un contatore nello stato 1, a cui si applica il comando "add 1", passa nello stato 2. Le macchine a stati modellano tutto, computer compreso, quindi con un log replicato si può svolgere qualunque calcolo in modo distribuito. Un log replicato dà una **macchina a stati replicata**: tutti i server eseguono gli stessi comandi nello stesso ordine.

### Con quali ipotesi funziona Raft?

- **Il sistema progredisce finché una maggioranza dei server è attiva**, e, cosa che le slide non dicono, finché il sistema è in un periodo di sincronia. Se il sistema diventa asincrono Raft smette di funzionare, come mostra l'incidente alla fine della lezione.
- **I guasti sono crash**, e non ci sono guasti bizantini. La slide chiama questo modello fail-stop, nel senso di processi che si fermano; non è il modello fail-stop del corso, che comprende un perfect failure detector che Raft non ha.
- **I messaggi possono essere ritardati o persi**, ma non tutti: un link che perde ogni messaggio non si può usare per comunicare. Raft ritrasmette i suoi messaggi, e un messaggio inviato più e più volte prima o poi arriva, come nei fair-lossy link della lezione 2.

### Da quali parti è composto Raft?

La lezione segue le cinque parti delle slide:

1. **Leader election**: uno dei server viene scelto per fare da leader; quando il leader va in crash, il crash va rilevato e va scelto un nuovo leader.
2. **Funzionamento normale**: come si replica il log finché il leader non muore. I follower possono guastarsi, e Raft funziona in modo molto simile al primary-backup, con qualche differenza.
3. **Safety e consistenza dopo i cambi di leader**: come i log restano consistenti quando il leader cambia. È il problema chiave.
4. **Neutralizzare i vecchi leader**: in un sistema sincrono prima o poi un leader può non andare in crash, ma i suoi canali possono diventare lenti. Dopo un po' gli altri lo credono morto e proseguono senza di lui; quando il vecchio leader si riconnette, va fermato.
5. **Interazioni con i client**: come i client inviano i loro comandi, in modo che la semantica sia linearizzabile.

## Leader election

### In quali stati può trovarsi un server?

In ogni istante ogni server è in uno di tre stati:

- **Leader**: gestisce tutte le interazioni con i client e la replicazione del log. C'è al più un leader valido alla volta. Il leader è il primary del primary-backup.
- **Follower**: è del tutto passivo: non invia richieste, e risponde solo alle richieste che riceve. I follower sono i backup: il leader invia loro, per esempio, il comando \`add\` da aggiungere al log, e loro lo aggiungono.
- **Candidate**: un follower che non sente il leader da un po' di tempo, e prova a diventare il nuovo leader. I candidate sono i server che partecipano a un'elezione.

Nel funzionamento normale ci sono un leader e $N - 1$ follower.

Ogni server parte come follower. Un follower che non sente un leader prima di un timeout avvia un'elezione e diventa candidate. Un candidate la cui elezione finisce senza vincitore, di nuovo per un timeout, avvia una nuova elezione. Un candidate che riceve i voti di una maggioranza dei server diventa leader, mentre un candidate che scopre il leader attuale, o un term più alto, torna follower. Un leader che scopre un server con un term più alto, perché è stato isolato e gli altri sono andati avanti senza di lui, si dimette (step down) e diventa follower.

![Tre riquadri arrotondati in fila: Follower, Candidate e Leader. Una freccia con la scritta start entra in Follower. Una freccia nera da Follower a Candidate dice timeout, start election; un anello nero su Candidate dice timeout, new election; una freccia nera da Candidate a Leader dice receive votes from majority of servers. Una freccia rossa da Candidate a Follower dice discover current server or higher term, e una lunga freccia rossa da Leader a Follower dice discover server with higher term; accanto alla sua punta è scritto step down, fra virgolette.](l19-states)
Gli stati di un server e le transizioni fra di essi, ridisegnati dalle slide con le stesse scritte, in inglese: va in timeout e avvia un'elezione; va in timeout e avvia una nuova elezione; riceve i voti di una maggioranza dei server; scopre il server in carica, cioè il leader attuale, o un term più alto; scopre un server con un term più alto. Le frecce nere portano verso il ruolo di leader, quelle rosse riportano a follower; la più in basso, segnata step down, è un leader che si dimette.

### Che cos'è un term?

Il tempo è diviso in **term**, numerati con interi consecutivi: term 1, term 2, term 3 e così via. Un term è simile a un'epoca, o a un round logico. Ogni term comincia con un'**elezione**, in cui uno o più candidate provano a diventare leader. Se un leader viene eletto, il resto del term è **funzionamento normale** sotto quel leader, che serve le operazioni dei client.

- In ogni term c'è al più un leader: due leader diversi non possono essere eletti nello stesso term.
- Alcuni term non hanno leader, perché l'elezione fallisce (uno split vote, spiegato più avanti); allora comincia un nuovo term, con una nuova elezione.
- Un nuovo term comincia quando qualcuno crede che il leader sia morto. In un sistema sincrono prima o poi la convinzione può essere sbagliata: il leader può essere vivo, con i messaggi lenti.
- Ogni server tiene il numero del term corrente, l'ultimo che conosce.

Il ruolo chiave dei term è riconoscere le informazioni obsolete, come i messaggi di un leader che è stato sostituito.

![Una barra orizzontale divisa in cinque segmenti con le scritte da Term 1 a Term 5, sopra una freccia con la scritta time. Ogni segmento comincia con una parte blu, l'elezione, seguita da una parte verde, il funzionamento normale, tranne Term 3, che è tutto blu; una freccia rossa con la scritta split vote: no leader lo indica. Una legenda spiega i due colori.](l19-terms)
I term sull'asse del tempo, ridisegnati dalle slide: ogni term comincia con un'elezione (in blu, election), seguita dal funzionamento normale sotto un solo leader (in verde, normal operation). Il term 3 finisce senza leader, per uno split vote, e il term successivo comincia subito con una nuova elezione. I term hanno lunghezze diverse, perché un term dura finché ci si fida del suo leader.

### Come si accorge un follower che il leader è andato in crash?

Con gli **heartbeat** e i **timeout**. Il leader invia periodicamente a ogni server un messaggio che significa "sono vivo". In Raft l'heartbeat è una richiesta \`AppendEntries\` senza voci: il leader chiede di aggiungere al log niente, il che non cambia nulla. Quando il leader ha un comando da replicare, la richiesta che lo trasporta prende il posto dell'heartbeat.

I messaggi di Raft sono **remote procedure call** (RPC). Il nome è altisonante per uno scambio semplice: un messaggio di richiesta, a cui il destinatario risponde con un messaggio di risposta, mentre il mittente attende finché la risposta arriva o il destinatario è morto.

Un follower si aspetta di ricevere richieste da un leader o da un candidate, e ogni volta che ne riceve una fa ripartire un timeout, il timeout di elezione. Se il timeout scade senza richieste, il follower assume che il leader sia andato in crash e avvia una nuova elezione. I valori tipici sono fra 100 e 500 millisecondi, a seconda della rete.

### Quali messaggi si scambiano i server?

Il riassunto delle slide elenca le due RPC di Raft:

| RPC | Inviata da | Argomenti | Risultati |
|---|---|---|---|
| \`RequestVote\` | un candidate, per raccogliere voti | \`term\`, il term del candidate; \`candidateId\`, il candidate che chiede il voto; \`lastLogIndex\` e \`lastLogTerm\`, indice e term dell'ultima voce del suo log | \`term\`, il term corrente del destinatario, con cui il candidate aggiorna il proprio; \`voteGranted\`, vero se il voto è concesso |
| \`AppendEntries\` | il leader, per replicare il log e trovare le inconsistenze, e come heartbeat | \`term\`, il term del leader; \`leaderId\`, perché i follower possano reindirizzare i client; \`prevLogIndex\` e \`prevLogTerm\`, indice e term della voce che precede le nuove; \`entries[]\`, le voci da memorizzare, nessuna per un heartbeat; \`commitIndex\`, l'ultima voce che si sa essere committed | \`term\`, il term corrente del destinatario, con cui il leader aggiorna il proprio; \`success\`, vero se il follower ha una voce che corrisponde a \`prevLogIndex\` e \`prevLogTerm\` |

Il riassunto elenca anche le regole di ogni ruolo, che le prossime sezioni spiegano, e lo stato che ogni server scrive su memoria stabile prima di rispondere a una RPC: il term corrente \`currentTerm\`, il candidate \`votedFor\` che ha ricevuto il suo voto nel term corrente, e il log. Questo stato conta nelle implementazioni, in cui un server riparte dopo un crash; nel modello crash-stop della lezione un server che va in crash non torna.

### Come si svolge un'elezione?

Un follower il cui timeout scade:

1. incrementa il suo term corrente;
2. diventa candidate;
3. vota per sé;
4. invia una \`RequestVote\` a tutti gli altri server, e riprova finché accade una di tre cose:
  - riceve i voti di una maggioranza dei server: diventa leader, e invia heartbeat \`AppendEntries\` a tutti gli altri server;
  - riceve una RPC da un leader valido: torna follower;
  - nessuno vince l'elezione, e il timeout di elezione scade: incrementa il term e avvia una nuova elezione.

Nell'esempio della lezione ci sono sei server, e nel term 1 il leader è $p_1$. A un certo punto $p_2$ smette di ricevere gli heartbeat di $p_1$: passa al term 2, diventa candidate, mette il proprio identificatore nel suo insieme dei voti e invia in broadcast una \`RequestVote\` per il term 2. $p_3$, $p_4$ e $p_5$, ancora nel term 1, ricevono la richiesta, vedono il term 2, passano al term 2 e danno il voto a $p_2$. Un server dà il voto al primo candidate che glielo chiede in un term, e una sola volta per term: se anche $p_6$ chiede loro il voto per il term 2, rifiutano, perché hanno già votato nel term 2, e per avere il loro voto $p_6$ deve passare al term 3. Con i voti di $p_2$, $p_3$, $p_4$ e $p_5$, quattro su sei, $p_2$ ha una maggioranza e diventa il leader del term 2. Il voto dipende anche dai log, come spiega la sezione sui cambi di leader.

### Perché un term non può avere due leader?

Perché ogni server dà al più un voto per term, e a un candidate servono i voti di una maggioranza. Due maggioranze dello stesso insieme di server hanno sempre un server in comune, e quel server avrebbe votato due volte nello stesso term. Nell'esempio, una volta che $p_2$ ha quattro voti su sei, i server rimasti sono solo due, e due voti su sei non sono una maggioranza: $p_6$ non può essere eletto nel term 2. È la **safety** dell'elezione: al più un vincitore per term.

### Che cos'è uno split vote, e come lo si rende improbabile?

Un'elezione può anche finire senza vincitore. Nell'esempio della lezione ci sono cinque server, e il leader $p_1$ è andato in crash. $p_2$ e $p_5$ perdono gli heartbeat più o meno nello stesso momento: passano entrambi al term 2, votano per sé e chiedono il voto agli altri. La richiesta di $p_2$ raggiunge $p_3$ in fretta, e quella di $p_5$ raggiunge $p_4$ in fretta, mentre le altre due richieste sono lente. $p_3$ vota per $p_2$, il primo che ha chiesto, e $p_4$ vota per $p_5$; quando arrivano le richieste lente, $p_3$ e $p_4$ rifiutano, perché hanno già votato nel term 2. $p_2$ e $p_5$ hanno due voti ciascuno, e la maggioranza di cinque è tre: nessuno vince. È uno **split vote** (voto diviso), e il term 2 ha solo la fase di elezione.

![Cinque linee orizzontali per i processi da p1 a p5. La linea di p1 si ferma presto con una stella. Più a destra, p2 e p5 hanno un punto blu con la scritta term 2. Due frecce blu continue vanno in fretta da p2 a p3 e da p5 a p4; due frecce blu tratteggiate vanno lentamente da p2 a p4 e da p5 a p3. Frecce rosse con la scritta vote vanno da p3 a p2 e da p4 a p5. Più tardi, frecce grigie con la scritta no vanno da p3 a p5 e da p4 a p2. Alla fine la scritta 2 votes: p2, p3 è sulla linea di p2, e la scritta 2 votes: p4, p5 sulla linea di p5.](l19-split-vote)
Lo split vote della lezione come diagramma spazio-tempo. Il leader $p_1$ va in crash (la stella); $p_2$ e $p_5$ vanno in timeout insieme, passano al term 2 e inviano le loro richieste di voto, in blu: continue quelle veloci, tratteggiate quelle lente. $p_3$ e $p_4$ votano per la prima richiesta che ricevono (vote, in rosso) e rifiutano la seconda (no, in grigio). Ogni candidate ha due voti (2 votes), il proprio e un altro, e la maggioranza di cinque è tre. Le richieste a $p_1$, che è in crash, e quelle fra i due candidate, che si rifiutano a vicenda perché ciascuno ha votato per sé, non sono disegnate.

Quando un candidate avvia un'elezione fa partire anche un timeout. Se il timeout scade e nessun leader è stato eletto, il term è andato male, e il candidate avvia l'elezione del term successivo. Se $p_2$ e $p_5$ lo fanno di nuovo nello stesso momento, il voto può dividersi di nuovo, e così via per sempre. L'elezione è safe, perché non elegge mai due leader in un term, ma non è live.

La **liveness** che le slide richiedono è che prima o poi un candidate vinca, e Raft rende improbabili gli split vote con **timeout casuali**: ogni server sceglie il suo timeout di elezione a caso in un intervallo $[T, 2T]$. È la stessa idea del backoff esponenziale delle reti di calcolatori, che evita le collisioni nel controllo di accesso al mezzo. È probabile che due server scelgano due timeout diversi: quello con il timeout più breve avvia per primo la sua elezione e, se $T$ è molto maggiore del tempo di un broadcast, raccoglie i voti prima che l'altro si svegli. Di solito un server va in timeout e vince l'elezione prima che gli altri si sveglino.

Le slide aggiungono che il sistema è assunto sincrono prima o poi, e chiedono perché. Il meccanismo funziona solo quando il sistema è sincrono. Se $p_3$ avvia la sua elezione al minuto 3 e $p_2$ al minuto 5, $p_3$ vince, perché in due minuti una rete veloce diffonde le sue richieste a tutti; ma in un periodo di asincronia le richieste di $p_3$ possono metterci due minuti, $p_2$ parte al minuto 5, e le due elezioni si scontrano di nuovo. In un sistema sincrono prima o poi c'è un istante dopo il quale il sistema è sincrono per sempre, e da lì in poi i timeout casuali eleggono un leader.

### Si possono evitare del tutto gli split vote?

No. Un meccanismo che evitasse sempre gli split vote, anche in un periodo di asincronia, eleggerebbe sempre un leader, e il leader risolverebbe poi il consenso: FLP (lezione 15) lo vieta. È il problema dei dueling proposers di Paxos (lezione 15) visto da un'altra prospettiva: lì due proposer si uccidono a vicenda il prepare, qui due candidate si uccidono a vicenda l'elezione, e più avanti nella lezione anche i leader di Raft si depongono a vicenda. Finché il sistema è asincrono un algoritmo è o safe o live, non entrambe le cose. Ogni algoritmo sceglie la safety, perché una macchina a stati che non è safe va in uno stato sbagliato e risponde male ai client: in un periodo di asincronia gli algoritmi si bloccano, e riprendono quando il sistema torna sincrono.

Due idee che vengono in mente non aiutano:

- **Un numero dispari di server.** Il voto può dividersi lo stesso: con cinque server e tre candidate i voti possono ripartirsi come 2, 2 e 1, e nessuno arriva a tre. Inoltre, appena un server va in crash, i server vivi sono in numero pari.
- **Le priorità**, per esempio far partire per primo il server con l'identificatore più basso. Se il server con la priorità è morto, gli altri attendono per sempre; se smettono di attendere dopo un timeout, un server con la priorità che è solo lento viene preso per morto, e le elezioni si scontrano di nuovo. Un server deve comunque dare il voto al primo candidate che lo chiede, perché non può sapere se un candidate con un identificatore più basso è vivo. Raft non usa le priorità, che renderebbero l'algoritmo più difficile in altri casi.

## La replicazione del log

### Com'è strutturato il log?

Ogni log è una sequenza di **voci** (entry), numerate da un **indice**: l'indice 1 è la prima posizione. Una voce contiene:

- il **term** in cui è stata creata, cioè il term del leader che l'ha generata;
- il **comando** da eseguire, che dipende dall'oggetto: nel caso più generale, un'istruzione qualsiasi.

Nell'esempio delle slide i log dei follower sono più corti di quello del leader, o lunghi quanto lui: il leader ha inviato le sue voci, e alcune non sono ancora arrivate.

![Cinque log uno sopra l'altro, con gli indici da 1 a 8 in alto. Ogni casella mostra un term sopra un comando. Il leader ha 1 add, 1 cmp, 1 ret, 2 mov, 3 jmp, 3 div, 3 shl e 3 sub. I quattro follower hanno le prime cinque di queste voci, tutte e otto, le prime due, e le prime sette. Una parentesi rossa sotto i log, dall'indice 1 all'indice 7, ha la scritta committed entries.](l19-log)
La struttura del log, ridisegnata dalle slide con gli stessi dati: ogni casella è una voce, con il suo term sopra e il suo comando sotto, e i colori distinguono i term. Le voci da 1 a 7 sono committed (committed entries), perché ognuna è memorizzata su almeno tre server su cinque; la voce 8 è solo sul leader e sul secondo follower.

La posizione 2 può contenere voci dello stesso term ma con comandi diversi, per esempio \`cmp\` su metà delle repliche e \`add\` sull'altra metà? No. Le voci del term 1 sono state create tutte dal leader del term 1, che è unico, e un leader che inviasse due comandi diversi per la stessa posizione sarebbe impazzito. Il leader invia i comandi a ogni follower nello stesso ordine. La replicazione non usa un total order broadcast: è un broadcast da un solo mittente, in ordine FIFO, che si ottiene facilmente numerando i messaggi.

### Quando una voce è committed?

Il leader risponde al client solo quando la voce è **committed**: quando sa che l'operazione è stata eseguita in una certa posizione, e che tutti la vedranno in quella posizione.

Nel primary-backup con un perfect failure detector (lezione 18) il primary attendeva le conferme di tutti i processi vivi, e per sapere chi era vivo gli serviva $\\mathcal{P}$, che in un sistema sincrono prima o poi non si può costruire. In Raft il leader attende una maggioranza: una voce è committed quando è memorizzata su una maggioranza dei server, leader compreso. Una voce committed è durevole, e le macchine a stati prima o poi la eseguiranno.

Perché una maggioranza? Perché una minoranza può andare in crash per intero. Si supponga che il leader risponda dopo le conferme di una minoranza, se stesso compreso. Il client prende il risultato e se ne va, e può anche disconnettersi. Se poi tutti i server che hanno visto il comando vanno in crash, il comando sparisce per sempre: viene eletto un nuovo leader che non l'ha mai visto, mentre il client crede che il suo comando sarà visto da tutti in futuro.

Le slide avvertono che questa definizione di committed vale durante il funzionamento normale: quando il leader cambia non basta, e più avanti verrà raffinata.

### Dove si è già visto questo schema?

A un server serve una maggioranza per diventare il leader di un term, e poi una seconda maggioranza per rendere committed ogni voce. È lo schema di Paxos (lezione 15): una maggioranza di promesse nella prima fase, e poi una maggioranza di accettazioni nella seconda. Gli algoritmi che risolvono il consenso nei sistemi sincroni prima o poi hanno due fasi di questo tipo, e di un algoritmo che dice di risolverlo con una sola fase non ci si deve fidare. La struttura degli algoritmi discende dai risultati di impossibilità, le cui dimostrazioni non fanno parte del corso.

### Come funziona Raft mentre il leader è corretto?

1. Il client invia il suo comando al leader.
2. Il leader aggiunge il comando al proprio log.
3. Il leader invia una \`AppendEntries\` ai follower, e attende una maggioranza di conferme.
4. Quando la nuova voce è committed, il leader passa il comando alla sua macchina a stati e restituisce il risultato al client. Comunica ai follower quali voci sono committed nelle sue richieste \`AppendEntries\` successive, tramite \`commitIndex\`, e i follower passano i comandi committed alle loro macchine a stati.

Se nel frattempo un altro client invia una richiesta, il leader fa lo stesso per lei: è il leader che decide l'ordine dei comandi. Se un follower va in crash o è lento, il leader continua a riprovare le sue richieste. Un follower in crash non risponderà mai, il che non fa danni; uno lento prima o poi riceverà i comandi, in ordine.

Le prestazioni sono ottime nel caso comune: un comando richiede una RPC riuscita verso una maggioranza qualsiasi dei server. Con $N$ server un comando costa circa $2N$ messaggi, $N$ per raggiungere tutti e $N$ per tornare indietro. Su un term il costo è quello dell'elezione, pagato una volta all'inizio, più $2N$ messaggi per ciascuna delle $C$ richieste dei client. Con meno di $N$ messaggi non si raggiungono tutti, quindi finché il leader non muore Raft fa il meglio possibile. Questo vale se i follower non sono né in crash né lenti: altrimenti il leader continua a riprovare, e il numero di messaggi dipende dai timeout, e non è più limitato.

### Quale proprietà lega i log di server diversi?

La **log consistency**, la consistenza dei log. Se due voci su server diversi hanno lo stesso indice e lo stesso term:

- contengono lo stesso comando, perché le ha inviate lo stesso leader, che invia un solo comando per ogni posizione;
- i due log sono identici in tutte le voci precedenti.

Ne segue che se una voce è committed, sono committed anche tutte le voci precedenti.

Nell'esempio delle slide due log sono uguali fino all'indice 5 e differiscono all'indice 6, dove il primo ha \`div\` del term 3 e il secondo \`sub\` del term 4. Può succedere. Il secondo server non ha ricevuto \`div\`, perché il messaggio era lento; nel frattempo qualcuno ha avviato un'elezione per il term 4, e qualcuno l'ha vinta, perché una voce del term 4 esiste solo se è stato eletto un leader del term 4, con una maggioranza, e ha iniziato a spingere le sue voci.

Lungo un log i term non diminuiscono mai, quindi un log con i term 1, 4, 3, 2 è impossibile. Un leader aggiunge solo voci del proprio term, il più alto che conosce, e un server che è passato a un term rifiuta i messaggi dei term più vecchi: si fida solo del leader del suo term, perché i leader più vecchi sono morti o lenti. Come in Paxos, passare a un nuovo term uccide i term più vecchi, almeno localmente su quel server.

Siccome voci uguali implicano prefissi uguali, un'implementazione può scartare l'inizio dei log una volta che ogni server vivo lo possiede; la lezione non entra in questa ottimizzazione.

### Come impone il leader la log consistency?

Con il **controllo di consistenza** (consistency check) di \`AppendEntries\`. Ogni richiesta porta l'indice e il term della voce che precede le nuove, \`prevLogIndex\` e \`prevLogTerm\`, e il follower accetta le nuove voci solo se il suo log ha una voce corrispondente a quell'indice; altrimenti rifiuta la richiesta.

Nell'esempio delle slide il leader del term 3 spinge \`jmp\` all'indice 5, e dice: aggiungila solo se la tua voce all'indice 4 è del term 2. Il term basta, e il comando di quella voce, \`mov\`, non serve inviarlo. Il primo follower ha \`mov\` del term 2 all'indice 4, e accetta. Il secondo ha \`shl\` del term 1 all'indice 4, e rifiuta: risponde che non può aggiungere, perché la sua voce precedente è diversa da quella del leader.

![Due coppie di log separate da una linea punteggiata, con gli indici da 1 a 5 in alto. In entrambe le coppie il leader ha 1 add, 1 cmp, 1 ret, 2 mov, 3 jmp, e la scritta dice entry 5, preceded by (4, term 2). Nella prima coppia il follower ha 1 add, 1 cmp, 1 ret, 2 mov, e la scritta dice succeeds: matching entry. Nella seconda coppia il follower ha 1 add, 1 cmp, 1 ret, 1 shl, e la scritta dice fails: term 1 at index 4, in rosso. Dei riquadri rossi tratteggiati circondano l'indice 4 in ogni log.](l19-check)
Il controllo di consistenza, ridisegnato dalle slide. Il leader invia la voce 5 (\`jmp\`, del term 3) insieme all'indice e al term della voce che la precede, 4 e 2, e il follower li confronta con la propria voce 4 (i riquadri tratteggiati). Sopra, il follower ha \`mov\` del term 2 e accetta (succeeds); sotto, ha \`shl\` del term 1 e rifiuta (fails).

Il controllo è il passo di un'induzione. Ogni volta che una voce è stata aggiunta, la sua precedente è stata controllata; quindi, se due log concordano su una voce, concordano sulla precedente, che è stata controllata quando quella voce è stata aggiunta, e così via fino alla prima voce. La lezione non mostra la dimostrazione.

Un follower che continua a rifiutare non è morto, ma il suo log va riparato: è il leader che cancella le sue voci sbagliate e le sostituisce con le proprie, come spiega la prossima sezione.

## Cambi di leader e safety

### In che stato può trovare i log un nuovo leader?

All'inizio di un nuovo term il vecchio leader può aver lasciato alcune voci replicate solo in parte. Il nuovo leader non fa passi speciali: avvia semplicemente il funzionamento normale. **Il log del leader è la verità**: il leader non toglie mai voci dal proprio log, aggiunge soltanto, e prima o poi rende i log dei follower identici al proprio, costringendoli a togliere le voci diverse.

Più crash di fila possono lasciare molte voci estranee, come nei cinque log delle slide. Quali voci sono committed? Le voci 1 e 2, che sono su ogni server, e la voce 3, che è su $s_1$, $s_2$ e $s_3$ con term 5, una maggioranza. Nessun'altra voce è committed.

![Cinque log con le scritte da s1 a s5, con gli indici da 1 a 7 in alto; ogni casella mostra un term. s1 ha 1 1 5 6 6 6, s2 ha 1 1 5 6 7 7 7, s3 ha 1 1 5 5, s4 ha 1 1 2 4, e s5 ha 1 1 2 2 3 3 3. Una linea rossa tratteggiata circonda gli indici 1 e 2 di tutti i log e l'indice 3 di s1, s2 e s3. A destra, s1, s2 e s3 hanno la scritta can be elected, e s4 e s5 cannot be elected, in rosso.](l19-leader-changes)
Cinque log dopo più crash, ridisegnati dalle slide (sono mostrati solo i term). La linea tratteggiata racchiude le voci committed: gli indici 1 e 2, su ogni server, e l'indice 3, su tre server su cinque. A destra, quali server possono essere eletti (can be elected) con la regola di voto spiegata più avanti: esattamente quelli il cui log contiene tutte le voci committed. Le scritte a destra non sono nelle slide.

Le voci committed non devono essere sovrascritte, quindi il nuovo leader deve averle: solo $s_1$, $s_2$ o $s_3$ possono essere eletti. Se $s_5$ diventasse leader, proverebbe a sostituire la voce del term 5 all'indice 3 con la propria voce del term 2. Una voce che non è committed si può cancellare, come quella voce del term 2 su $s_5$. Una voce committed no, perché quando una voce è committed il leader fa una cosa che non si può disfare: risponde al client. Da quel momento il client sa che la sua operazione è stata eseguita, e cancellare l'operazione violerebbe il contratto con il client: l'oggetto non sarebbe più linearizzabile.

### Che cosa richiede la safety in Raft?

Il **requisito di safety**: una volta che una voce del log è stata applicata a una macchina a stati, nessun'altra macchina a stati deve applicare un valore diverso per quella voce. Se all'indice 3 è stata resa committed un'operazione, per esempio un add, nessun server potrà in futuro rendere committed un sub all'indice 3.

Raft lo garantisce con la sua **proprietà di safety**: se un leader ha deciso che una voce del log è committed, quella voce sarà presente nei log di tutti i leader futuri. La proprietà implica il requisito perché:

- i leader non sovrascrivono mai le voci dei propri log;
- solo le voci del log del leader possono diventare committed, perché un server che non è il leader non può spingere voci sugli altri, che non le accetterebbero;
- le voci devono essere committed prima di essere applicate alla macchina a stati, e prima della risposta al client.

Per ottenere la proprietà, Raft cambia due cose rispetto a quanto visto finora: restringe la leader election, in modo che un server senza le voci committed non possa essere eletto, e raffina la definizione di committed.

### Come sceglie il voto un leader con tutte le voci committed?

Un server non può sapere quali voci sono committed. Nell'esempio delle slide ci sono tre server: il primo e il terzo hanno la voce 5, il secondo no, e il terzo diventa irraggiungibile durante il cambio di leader. La voce 5 è di fatto su una maggioranza, ma con il terzo server irraggiungibile gli altri due non possono sapere se è committed. L'elezione sceglie quindi il candidate il cui log ha **più probabilità di contenere tutte le voci committed**.

Un candidate include nella sua \`RequestVote\` l'indice e il term della sua ultima voce, \`lastLogIndex\` e \`lastLogTerm\`, e un server votante $V$ nega il voto a un candidate $C$ se il proprio log è "più completo":

$$(\\mathit{lastTerm}_V > \\mathit{lastTerm}_C) \\lor (\\mathit{lastTerm}_V = \\mathit{lastTerm}_C \\land \\mathit{lastIndex}_V > \\mathit{lastIndex}_C)$$

cioè se l'ultima voce di $V$ ha un term più alto, oppure lo stesso term e un indice più alto. Il leader avrà allora il log più completo fra quelli della maggioranza che lo elegge.

Nell'esempio della lezione $p_1$ ha tre voci del term 1 e due del term 2, e $p_2$ ha tre voci del term 1 e una del term 2. Quando $p_2$ chiede il voto a $p_1$, $p_1$ confronta i due log: gli ultimi term sono uguali, ma $p_1$ ha due voci del term 2 e $p_2$ una sola. $p_1$ ha visto di più, e nega il voto.

### Quando è committed una voce del term corrente?

Il primo dei due casi delle slide: il leader decide che una voce del suo term corrente è committed. $s_1$ è il leader del term 2, e la sua \`AppendEntries\` per la voce 4 è appena riuscita su $s_3$: la voce 4, del term 2, è ora su $s_1$, $s_2$ e $s_3$, una maggioranza, ed è committed.

![Cinque log con le scritte da s1 a s5 e gli indici da 1 a 6 in alto: s1 ha 1 1 2 2 2, s2 e s3 hanno 1 1 2 2, s4 ha 1 1 2, e s5 ha 1 1. Un riquadro rosso tratteggiato circonda l'indice 4 di s3. A destra, in blu, leader for term 2 accanto a s1 e AppendEntries just succeeded accanto a s3; in rosso, cannot be elected for term 3 accanto a s4 e s5.](l19-commit-current)
Il primo caso delle slide, ridisegnato con gli stessi log: $s_1$ è il leader del term 2, e la sua \`AppendEntries\` per la voce 4 è appena riuscita su $s_3$ (il riquadro tratteggiato). La voce 4 è ora su tre server su cinque, e né $s_4$ né $s_5$ possono essere eletti per il term 3.

La decisione è sicura, perché il leader del term 3 deve contenere la voce 4. $s_2$ e $s_3$ possono essere eletti, perché tutti votano per loro. $s_4$ no: quando chiede il voto a $s_1$, $s_2$ o $s_3$, questi vedono lo stesso ultimo term, 2, ma un log più lungo di quello di $s_4$, e glielo negano, quindi $s_4$ può raccogliere solo il proprio voto e quello di $s_5$. Nemmeno $s_5$, la cui ultima voce ha term 1: tutti gli altri gli negano il voto. Ogni server che può essere eletto contiene dunque la voce 4, e il leader del term 2 può rispondere al client: anche se muore adesso, qualunque server diventi leader contiene la voce, finisce di replicarla e, se il client chiede di nuovo, trova l'operazione nel suo log e risponde.

### Perché una maggioranza non basta per una voce di un term precedente?

Il secondo caso: il leader sta cercando di completare il commit di una voce di un term precedente. $s_1$ è il leader del term 4 e sta replicando la sua voce 3, che è del term 2: la \`AppendEntries\` è appena riuscita su $s_3$, quindi la voce 3 è ora su $s_1$, $s_2$ e $s_3$, una maggioranza. Eppure **non è committed in modo sicuro**. $s_5$ può ancora essere eletto leader per il term 5, per esempio se $s_1$ va in crash adesso: la sua ultima voce ha term 3, più alto del term 2 delle ultime voci di $s_2$, $s_3$ e $s_4$, che gli danno il voto. Una volta eletto, $s_5$ sovrascriverebbe la voce 3 su $s_1$, $s_2$ e $s_3$ con le proprie voci del term 3.

![Cinque log con le scritte da s1 a s5 e gli indici da 1 a 6 in alto: s1 ha 1 1 2 4, s2 e s3 hanno 1 1 2, s4 ha 1 1, e s5 ha 1 1 3 3 3. Un riquadro rosso tratteggiato circonda l'indice 3 di s3. A destra, in blu, leader for term 4 accanto a s1 e AppendEntries just succeeded accanto a s3; in rosso, can be elected for term 5 accanto a s5.](l19-commit-earlier)
Il secondo caso delle slide, ridisegnato con gli stessi log: $s_1$, il leader del term 4, ha appena replicato su $s_3$ la sua voce 3, che è del term 2 (il riquadro tratteggiato). La voce è su una maggioranza, ma $s_5$, la cui ultima voce ha term 3, può ancora essere eletto per il term 5 e sovrascriverla.

Come può $s_5$ avere tre voci del term 3 che nessun altro ha? La lezione ricostruisce una storia possibile:

1. Le voci 1 e 2, del term 1, sono su ogni server. $s_1$ è il leader del term 2: aggiunge la voce 3 al proprio log, ma i suoi messaggi sono lenti, e nessun altro la riceve.
2. $s_5$ smette di fidarsi del leader del term 2 e avvia un'elezione per il term 3. $s_2$, $s_3$ e $s_4$, i cui log non sono più completi del suo, votano per lui. $s_1$ nega il voto, perché il suo log è più completo, ma passa al term 3. $s_5$ diventa il leader del term 3.
3. I client inviano comandi a $s_5$, che aggiunge tre voci del term 3 al proprio log. Ma $s_5$ è isolato dalla rete: i suoi messaggi, heartbeat compresi, sono lenti e non raggiungono nessuno.
4. $s_1$ non vede mai la fine dell'elezione del term 3, avvia un'elezione per il term 4, e la vince con i voti di $s_2$, $s_3$ e $s_4$. Come leader del term 4 aggiunge la voce del term 4 e inizia a spingere il suo log, cominciando dalla voce 3, del term 2.

$s_5$ non sa nemmeno ancora di non essere più il leader: lo scoprirà da un messaggio del term 4, e si dimetterà.

### Quale regola decide quando una voce è committed?

La nuova regola di commit delle slide. Perché un leader decida che una voce è committed:

- la voce deve essere memorizzata su una maggioranza dei server, e
- anche almeno una nuova voce del term del leader deve essere memorizzata su una maggioranza dei server.

Nell'esempio, una volta che $s_1$ ha spinto la voce 4, del term 4, su $s_2$ e $s_3$, la voce 4 è committed, e $s_5$ non può più essere eletto leader per il term 5: la sua ultima voce ha term 3, e $s_1$, $s_2$ e $s_3$, la cui ultima voce ha term 4, gli negano il voto, quindi $s_5$ può raccogliere al più il proprio voto e quello di $s_4$. Le voci 3 e 4 sono entrambe al sicuro. Ogni server che può ancora essere eletto contiene la voce 3: spingere la nuova voce ha anche eliminato ogni altro server che credeva in un term più vecchio.

![Cinque log con le scritte da s1 a s5 e gli indici da 1 a 6 in alto: s1, s2 e s3 hanno 1 1 2 4, s4 ha 1 1, e s5 ha 1 1 3 3 3. Un riquadro rosso tratteggiato circonda l'indice 4 di s1, s2 e s3. A destra, in blu, leader for term 4 accanto a s1; in rosso, cannot be elected for term 5 accanto a s5.](l19-commit-rule)
La nuova regola di commit all'opera, ridisegnata dalle slide: $s_1$ ha memorizzato la voce 4, del suo term 4, su $s_2$ e $s_3$ (il riquadro tratteggiato). Ora $s_5$ non può essere eletto per il term 5, e le voci 3 e 4 sono entrambe committed.

Riassumendo, una voce $X$ spinta dal leader del term 4 è committed secondo una di due regole:

- se il term di $X$ è 4, il term del leader, $X$ è committed quando è su una maggioranza, come prima;
- se il term di $X$ è minore di 4, perché $X$ è stata generata da un leader più vecchio, una maggioranza non basta: $X$ è committed quando il leader memorizza su una maggioranza una voce successiva $Y$ del term 4. Allora $Y$, $X$ e tutte le voci che le precedono sono committed.

La combinazione della regola di elezione e della regola di commit rende Raft sicuro. L'unico cambiamento riguarda le voci dei vecchi leader: per le voci generate dal leader stesso la regola è quella già vista.

### Come ripara il nuovo leader i log dei follower?

I cambi di leader possono lasciare i log in stati molto diversi. Nell'esempio delle slide il leader del term 8 ha dieci voci, e un follower può:

- mancare di voci, come (a), a cui manca l'ultima, e (b), a cui mancano le ultime sei;
- avere voci estranee, come (c), con un'undicesima voce del term 6, e (d), con due voci del term 7;
- entrambe le cose, come (e), che ha voci del term 4 agli indici 6 e 7, dove il leader ha voci del term 5, e a cui mancano le ultime tre, e (f), che ha voci dei term 2 e 3 dall'indice 4 in poi.

Un follower può avere più voci del leader, perché un server può essere eletto finché una maggioranza dei server ha un log non più completo del suo.

![Il log del leader del term 8, 1 1 1 4 4 5 5 6 6 6, sopra sei log di follower con le scritte da a a f, con gli indici da 1 a 12 in alto. a ha 1 1 1 4 4 5 5 6 6, con un riquadro blu tratteggiato sull'indice vuoto 10; b ha 1 1 1 4, con un riquadro blu tratteggiato dall'indice 5 al 10; c ha 1 1 1 4 4 5 5 6 6 6 6, con un riquadro rosso tratteggiato sull'indice 11; d ha 1 1 1 4 4 5 5 6 6 6 7 7, con un riquadro rosso tratteggiato sugli indici 11 e 12; e ha 1 1 1 4 4 4 4, con un riquadro rosso sugli indici 6 e 7 e uno blu da 8 a 10; f ha 1 1 1 2 2 2 3 3 3 3 3, con un riquadro rosso dall'indice 4 all'11. A destra: missing per a e b, extraneous per c e d, both per e e f.](l19-inconsistencies)
I possibili log dei follower quando subentra un leader del term 8, ridisegnati dalle slide con gli stessi dati. I riquadri rossi circondano le voci estranee (extraneous), che il leader farà cancellare al follower, e quelli blu le posizioni che mancano al follower (missing). La slide segna solo le posizioni mancanti di (e), ma anche le sue voci 6 e 7, del term 4, sono estranee. In (f) mancano anche le voci del leader dall'indice 4 in poi, che prenderanno il posto di quelle rosse.

Il nuovo leader deve rendere i log dei follower consistenti con il proprio: cancellare le voci estranee e aggiungere quelle mancanti. Per ogni follower il leader tiene \`nextIndex\`, l'indice della prossima voce del log da inviare a quel follower, inizializzato a uno più l'ultimo indice del leader. Quando il controllo di consistenza di \`AppendEntries\` fallisce, il leader decrementa \`nextIndex\` e riprova. Il leader e il follower tornano indietro insieme fino alla prima posizione in cui i loro log sono uguali, e da lì il leader spinge le sue voci.

Nell'esempio delle slide il leader del term 7 ha dieci voci, quindi \`nextIndex\` parte da 11 per ogni follower.

- Il follower (a) ha quattro voci. La prima \`AppendEntries\` porta le voci dall'indice 11 in poi, che non ci sono, precedute dalla voce 10 del term 6: il follower non ha la voce 10, e rifiuta. Il leader decrementa \`nextIndex\` a 10 e invia la voce 10, preceduta dalla voce 9: di nuovo rifiutata. Tornando indietro così, \`nextIndex\` arriva a 5: la voce precedente è la 4, del term 4, che il follower ha, e il controllo riesce. Il leader spinge allora le voci da 5 a 10.
- Il follower (b) ha undici voci, dei term 2 e 3 dall'indice 4 in poi. Ogni tentativo fallisce finché \`nextIndex\` arriva a 4, la cui voce precedente, la 3 del term 1, corrisponde. Il follower sovrascrive la sua voce 4 con la voce del term 4 del leader e, quando sovrascrive una voce inconsistente, cancella tutte le voci che la seguono. Poi il leader spinge le voci da 5 a 10.

In questo modo il leader scopre, per ogni follower, la posizione fino alla quale i loro log concordano: l'indice 4 per (a), l'indice 3 per (b).

![Quattro log con gli indici da 1 a 11 in alto. Il leader del term 7 ha 1 1 1 4 4 5 5 6 6 6. Il follower a ha 1 1 1 4, con un riquadro rosso tratteggiato sull'indice vuoto 5 e la scritta nextIndex = 5. Il follower b ha 1 1 1 2 2 2 3 3 3 3 3, con un riquadro rosso tratteggiato sull'indice 4, una linea rossa che attraversa gli indici da 4 a 11 e la scritta nextIndex = 4. L'ultima riga, b afterwards, ha 1 1 1 4.](l19-repair)
La riparazione dei log, ridisegnata dalle slide con gli stessi dati. \`nextIndex\` parte da 11 per entrambi i follower e scende a ogni controllo fallito; la figura mostra il valore al quale il controllo riesce, con un riquadro tratteggiato sulla posizione che il leader riempie. La linea rossa segna le voci di (b) che vengono cancellate quando la sua voce 4 è sovrascritta, e l'ultima riga è (b) subito dopo (afterwards). Poi il leader invia a entrambi i follower le sue voci fino all'indice 10.

## Vecchi leader e client

### Che cosa succede se un vecchio leader non è morto?

Un leader deposto può non essere morto. Può essere stato disconnesso dalla rete per un po', o i suoi canali possono essere diventati lenti; nel frattempo gli altri server eleggono un nuovo leader; poi il vecchio leader si riconnette, e prova a rendere committed le voci del suo log. Per esempio, un leader del term 3 è lento, il sistema va avanti fino al term 8, e il vecchio leader crede ancora di essere il leader del term 3.

I term servono a riconoscere i leader superati, e anche i candidate superati:

- ogni RPC porta il term del suo mittente;
- se il term del mittente è più vecchio, il destinatario rifiuta la RPC, e il mittente torna follower e aggiorna il suo term;
- se il term del destinatario è più vecchio, il destinatario torna follower, aggiorna il suo term, e poi elabora la RPC normalmente.

Così un leader del term 3 che vede un messaggio del term 4, o di qualunque term più alto, smette subito di essere leader e diventa follower: è lo **step down**. E un server nel term 5 che riceve un messaggio del term 4, 3 o 2 lo scarta, perché è in ritardo.

Funziona perché un'elezione aggiorna i term di una maggioranza dei server. Un candidate eletto per il term 3 ha raccolto i voti di una maggioranza, quindi una maggioranza dei server è nel term 3, e ogni operazione del term 2 muore nel momento dell'elezione. Un leader deposto non può rendere committed nuove voci.

### Come interagiscono i client con Raft?

Un client invia i suoi comandi al leader. Se non conosce il leader, contatta un server qualsiasi, e un server che non è il leader lo reindirizza al leader: i follower conoscono il leader dal \`leaderId\` di \`AppendEntries\`.

Il leader non risponde a un comando finché il comando non è stato scritto nel log, reso committed ed eseguito dalla sua macchina a stati. A quel punto il comando sarà nel log di ogni leader futuro, e non può più essere cancellato.

Se la richiesta va in timeout, per esempio perché il leader è andato in crash, il client invia di nuovo il comando a un altro server, prima o poi viene reindirizzato al nuovo leader, e riprova la richiesta con lui.

### Come si evita che un comando sia eseguito due volte?

Se il leader va in crash dopo aver eseguito un comando ma prima di rispondere, il client invia di nuovo il comando, e il nuovo leader non deve eseguirlo due volte. È il problema dello scenario 2 del primary-backup (lezione 18), e la soluzione è la stessa: il client inserisce in ogni comando un identificatore unico, fatto del proprio identificatore e di un numero di sequenza.

- Il server include l'identificatore nella voce del log.
- Prima di accettare un comando, il leader cerca nel suo log una voce con quell'identificatore.
- Se la trova, ignora il nuovo comando e restituisce la risposta di quello vecchio, che trova nel log.

Il risultato è una semantica **exactly-once**, finché il client non va in crash.

## Un caso reale: Cloudflare, novembre 2020

### Che cosa è successo a Cloudflare il 2 novembre 2020?

La lezione si chiude con un caso reale, che Cloudflare ha descritto nel resoconto "A Byzantine failure in the real world". Cloudflare è un fornitore di servizi Internet: una content delivery network, la protezione dagli attacchi denial of service (la pagina che controlla il browser prima di far entrare l'utente in un sito), e altro. La sua rete è una software-defined network: un data plane sposta i dati, e un control plane, con un'API e una dashboard che ricevono i comandi, controlla il data plane e può cambiarne la topologia.

Il 2 novembre 2020, alle 14:43 UTC, uno switch cominciò a guastarsi in parte. Non si spense, il che avrebbe semplicemente tolto un link dalla rete: continuò a funzionare, ma in modo asimmetrico, e non inoltrava tutti i pacchetti che riceveva. Lo switch si riprese da solo sei minuti dopo, ma gli effetti durarono molto di più: l'API e la dashboard, che fanno parte del control plane, rimasero degradate per 6 ore e 33 minuti. La percentuale di richieste riuscite dell'API scese a tratti al 75%, e la dashboard era fino a 80 volte più lenta del normale.

Un link che perde pacchetti non diventa un link bizantino. Le connessioni passano su TCP, che ritrasmette i pacchetti persi: l'informazione arriva comunque, ma lentamente, perché un pacchetto può dover essere inviato più volte. Il link è diventato **asincrono**, e il sistema è un sistema sincrono prima o poi che è salito sopra il suo limite di sincronia.

Lo switch degradato portava il traffico dei server di **etcd**, un archivio chiave-valore distribuito: un database in cui i valori si salvano sotto una chiave e si recuperano per chiave, come un dizionario in Python. L'archivio era replicato su tre server, così da continuare a funzionare se uno di essi si spegne, e dentro etcd la replicazione la fa Raft: il suo codice contiene un'implementazione di Raft, con i messaggi visti in questa lezione.

### Perché Raft smise di accettare scritture?

Dei tre server, il nodo 3 era il leader. Il traffico fra il nodo 1 e il nodo 3 passava dallo switch degradato, mentre il nodo 2 poteva parlare normalmente con entrambi. Il nodo 1 non riceveva più in tempo gli heartbeat del nodo 3, quindi avviò un'elezione per un nuovo term, e il nodo 3, vedendo il term più alto, si dimise. Il nodo 1 non poteva vincere, perché il nodo 2 continuava a votare per il nodo 3; inoltre il nodo 1 perdeva le voci inviate dal leader, quindi il suo log era meno completo. Ma il nodo 1 non riusciva a sentire in tempo neppure il nuovo leader, e avviava un'altra elezione, e così via.

Finché il link restò asincrono, Raft continuò a eleggere leader e a deporli: un leader riusciva a servire qualche richiesta, e poi una nuova elezione lo eliminava. Durante un'elezione nessuna scrittura può diventare committed, perché una scrittura ha bisogno di un leader che spinga la voce su una maggioranza prima di rispondere; le richieste dei client restavano in coda, in attesa. Il cluster etcd fu in pratica di sola lettura finché lo switch non si riprese.

Nessuno si comportò in modo bizantino: ogni server seguì il protocollo, e l'unico problema era un link diventato asincrono.

Il guasto ebbe anche un effetto a cascata su altri sistemi. Con etcd in sola lettura, alcuni cluster di database non potevano confermare che il loro primary fosse sano, e promossero automaticamente una replica a primary; le conseguenze di queste promozioni tennero l'API e la dashboard degradate per ore, molto dopo che lo switch si era ripreso.

### Era un guasto bizantino, e un altro algoritmo avrebbe salvato il sistema?

Il resoconto dice che i membri del cluster avevano visioni contrastanti della realtà, ciò che è "known in distributed systems theory as a Byzantine fault" (noto nella teoria dei sistemi distribuiti come guasto bizantino). Con le definizioni del corso non lo è: un processo bizantino si discosta dal protocollo, mentre qui ogni processo lo seguiva, e il sistema era un sistema sincrono prima o poi in un periodo di asincronia. Dopo le obiezioni della comunità del calcolo distribuito, gli autori aggiunsero un poscritto in cui dicono che il guasto si descrive meglio come guasto per omissione (omission fault) che come guasto bizantino: lo switch ometteva alcuni pacchetti, e a livello delle connessioni TCP i messaggi erano ritardati.

Su Twitter si discusse di aggiungere a Raft un meccanismo chiamato **pre-vote**, e il resoconto guarda agli algoritmi che tollerano i guasti bizantini come a una direzione per il futuro. Un algoritmo che tollera i guasti bizantini non sarebbe servito: i processi erano corretti, e l'ostacolo era l'asincronia. In generale nessun algoritmo salva un sistema che diventa asincrono: per FLP, finché il sistema è asincrono un algoritmo è o safe o live.

- Se mantiene la liveness, non è safe: qualcuno rende committed una cosa e qualcun altro un'altra, e client diversi vedono risultati diversi. È peggio di un sistema che si ferma.
- Così tutti gli algoritmi esistenti rinunciano alla liveness: quando il sistema non è sincrono smettono di progredire, e riprendono quando il sistema torna sincrono. È ciò che accadde a Cloudflare, dove etcd tornò a funzionare quando lo switch si riprese.

C'è una precisazione. In questo incidente era lento un solo link, e i nodi 2 e 3, che sono una maggioranza, potevano ancora parlarsi in tempo. FLP non vieta a un algoritmo di progredire in una situazione del genere: vieta un algoritmo che progredisca in ogni esecuzione asincrona. Il pre-vote è stato pensato per casi di questo tipo: prima di aumentare il suo term e avviare un'elezione, un server chiede agli altri se voterebbero per lui, e procede solo se una maggioranza è d'accordo. Il nodo 1, il cui log era indietro, non avrebbe ottenuto quella maggioranza, e non avrebbe potuto deporre il leader. Ciò che nessun algoritmo può fare è continuare a progredire qualunque sia l'asincronia.

La lezione che se ne trae è che FLP ha un impatto sul mondo reale: un risultato di impossibilità non si aggira con un algoritmo, e ogni sistema deve decidere a che cosa rinunciare quando la rete smette di essere sincrona.
`;export{e as default};