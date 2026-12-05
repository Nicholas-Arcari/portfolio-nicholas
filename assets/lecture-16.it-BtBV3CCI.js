var e=`## Lo pseudo-codice di Paxos, riga per riga

### Perché Paxos viene presentato una seconda volta, partendo dallo pseudo-codice?

La lezione precedente ha costruito Paxos a partire dalle sue proprietà: ogni requisito, da P1 a P2c, correggeva un problema di quello precedente, e un algoritmo che le mantiene è corretto per costruzione. Questa lezione fa il percorso inverso, come il corso ha fatto per tutti gli altri algoritmi: parte da uno pseudo-codice e dimostra che lo pseudo-codice è corretto. L'algoritmo è lo stesso; il codice è quello dell'articolo "A Simpler Proof for Paxos and Fast Paxos" (Marzullo, Mei e Meling).

Il codice ha tre costanti: l'insieme $A$ degli acceptor, il loro numero $n = |A|$, e il numero $f = \\lfloor (n-1)/2 \\rfloor$ di acceptor che possono andare in crash. Poiché $f < n/2$, un insieme di $n - f$ acceptor è una maggioranza:

| Acceptor $n$ | Crash tollerati $f$ | Maggioranza $n - f$ |
|---|---|---|
| $3$ | $1$ | $2$ |
| $4$ | $1$ | $3$ |
| $5$ | $2$ | $3$ |
| $6$ | $2$ | $4$ |

Un numero pari di acceptor non aiuta: quattro acceptor tollerano un crash, come tre, e sei ne tollerano due, come cinque. Il limite riguarda solo gli acceptor. I proposer possono andare in crash in qualunque numero, purché uno di loro continui a funzionare e possa portare l'algoritmo a una decisione.

### Che cosa fa un proposer?

\`\`\` Paxos: proposer p
Constants:
  A, n and f        // A is the set of acceptors, n = |A|, f = ⌊(n - 1)/2⌋

Init:
  crnd := -1        // current round number

on < Propose, val > do
  crnd := pickNextRound(crnd);
  cval := val;
  P := ∅;
  send < PREPARE, crnd > to A;

on < PROMISE, rnd, vrnd, vval > with rnd = crnd from acceptor a do
  P := P ∪ {(vrnd, vval)};

on event |P| ≥ n - f do
  j := max{vrnd : (vrnd, vval) ∈ P};
  if j ≥ 0 then
    V := {vval : (j, vval) ∈ P};
    cval := pick(V);      // the value voted in the largest round
  send < ACCEPT, crnd, cval > to A;
\`\`\`

Un proposer lavora in due fasi, le stesse della lezione precedente: prima prepara un round, poi invia la sua proposta per quel round.

- **Propose.** Quando viene proposto un valore, il proposer prende il suo prossimo numero di round con \`pickNextRound\`, che restituisce un numero maggiore di \`crnd\` fra quelli riservati a questo proposer. Memorizza il valore in \`cval\`, svuota \`P\` e invia \`PREPARE\` con il nuovo round a tutti gli acceptor.
- **Promise.** Un acceptor risponde con un \`PROMISE\` che porta tre numeri: il round \`rnd\` a cui sta rispondendo, e la coppia \`(vrnd, vval)\`, cioè l'ultimo round in cui quell'acceptor ha votato e il valore per cui ha votato. Il proposer mette la coppia in \`P\`. La condizione \`rnd = crnd\` è un filtro: una promessa che risponde a un \`PREPARE\` più vecchio dello stesso proposer e arriva in ritardo non corrisponde al round corrente, e viene scartata.
- **Accept.** La seconda fase comincia quando \`P\` contiene le risposte di una maggioranza, $n - f$ in tutto. Il proposer calcola \`j\`, il round più grande in cui uno di quegli acceptor ha votato, sceglie il valore in uno dei due modi qui sotto, e invia \`ACCEPT\` con il suo round e quel valore a tutti gli acceptor.
  - Se \`j ≥ 0\`, qualcuno ha votato. Il proposer rinuncia al proprio valore e prende il valore votato nel round \`j\`: quel valore potrebbe essere stato scelto, e il proposer non ha modo di saperlo.
  - Se \`j = -1\`, nessuno nella maggioranza ha mai votato, e \`cval\` resta il valore del proposer.

Come esempio, si prenda un sistema di tre acceptor e un proposer che invia \`PREPARE\` con il round $3$ e riceve due risposte. Il primo acceptor ha votato per il valore $10$ nel round $1$, e risponde \`PROMISE(3, 1, 10)\`. Il secondo non ha mai votato, e risponde \`PROMISE(3, -1, -1)\`, dove $-1$ è un numero di round fittizio che significa "nessun voto", il $\\bot$ della lezione precedente. Le due risposte sono una maggioranza e $j = 1$, quindi il proposer deve inviare \`ACCEPT(3, 10)\`, qualunque valore volesse proporre. Una promessa che porta un round diverso da $3$, perché risponde al \`PREPARE\` di un tentativo precedente di questo proposer, non entra in \`P\`.

### Che cosa fa un acceptor?

\`\`\` Paxos: acceptor a
Constants:
  L                 // the set of learners

Init:
  rnd := -1;
  vrnd := -1;
  vval := -1;

on < PREPARE, prnd > with prnd > rnd from proposer p do
  rnd := prnd;
  send < PROMISE, rnd, vrnd, vval > to proposer p;

on < ACCEPT, i, v > with i ≥ rnd from proposer p do
  rnd := i;
  vrnd := i;
  vval := v;
  send < LEARN, i, v > to L;
\`\`\`

Un acceptor conosce l'insieme \`L\` dei learner e tiene tre variabili, tutte uguali a $-1$ all'inizio: \`rnd\`, il round più grande che ha visto, che è la sua promessa, e la coppia \`vrnd\` e \`vval\`, l'ultimo round in cui ha votato e il valore per cui ha votato.

- **Prepare.** L'acceptor gestisce un \`PREPARE\` solo se il suo round \`prnd\` è maggiore di \`rnd\`. In quel caso passa al nuovo round, e questa è la promessa: d'ora in poi tutto ciò che è più vecchio verrà scartato. Risponde con un \`PROMISE\` che porta il nuovo round e il suo ultimo voto. Se \`prnd\` non è maggiore di \`rnd\`, l'acceptor non risponde affatto. Le figure della lezione precedente mostravano in questo caso una conferma negativa (NACK); questo codice non ne ha, e il silenzio ha lo stesso significato.
- **Accept.** L'acceptor accetta un \`ACCEPT\` il cui round \`i\` è maggiore o uguale a \`rnd\`. Uguale, quando è la proposta del round che l'acceptor ha promesso. Maggiore, quando quel round è stato preparato con le promesse di una maggioranza di cui questo acceptor non faceva parte: l'acceptor allora salta direttamente al round \`i\`. Accettare significa registrare il voto in \`vrnd\` e \`vval\`, sovrascrivendo quello precedente, e inviarlo a tutti i learner con \`LEARN\`. Un \`ACCEPT\` con un round minore di \`rnd\` appartiene a un round che l'acceptor ha promesso di rifiutare, e viene ignorato.

### Che cosa fa un learner, e perché il suo insieme è un multiinsieme?

\`\`\` Paxos: learner l
Init:
  V := ∅;

on < LEARN, (i, v) > from acceptor a do
  V := V ⊎ {(i, v)};

on event ∃ i, v : |{(i, v) : (i, v) ∈ V}| ≥ n - f do
  v is chosen;
\`\`\`

Un learner raccoglie in \`V\` le coppie \`(i, v)\` che gli acceptor inviano, e decide quando la stessa coppia è arrivata da una maggioranza di loro: il valore \`v\` è stato votato da $n - f$ acceptor nello stesso round \`i\`, che è la definizione di scelto.

Per questo conteggio \`V\` non può essere un insieme, dove un elemento o c'è o non c'è. È un **multiinsieme**, in cui lo stesso elemento può comparire più volte: in $\\{1, 1, 1, 2\\}$ l'elemento $1$ ha molteplicità $3$ e l'elemento $2$ ha molteplicità $1$. Un multiinsieme differisce da una lista solo perché i suoi elementi non hanno un ordine. Il simbolo \`⊎\` è l'unione di multiinsiemi, e l'ultimo evento scatta quando qualche coppia ha una molteplicità di almeno $n - f$.

- **Esempio:** con quattro acceptor, $n - f = 3$. Gli acceptor $a_1$, $a_2$ e $a_3$ inviano \`LEARN\` con la coppia $(1, 3)$, cioè round $1$ e valore $3$. Dopo il primo messaggio $V = \\{(1, 3)\\}$, dopo il secondo $V = \\{(1, 3), (1, 3)\\}$, e dopo il terzo $V = \\{(1, 3), (1, 3), (1, 3)\\}$: la coppia ha molteplicità $3$, l'evento scatta, e il learner decide $3$.

### Perché un proposer ha bisogno di un timeout, se il codice non ne ha?

Il codice non ha né conferme negative né timeout. Se il round di un proposer è troppo vecchio gli acceptor non rispondono, l'evento \`|P| ≥ n - f\` non scatta mai, e non succede nient'altro. Gli autori lasciano implicito un timer: un proposer che comincia un round fa partire anche un timeout, e se il timeout scade prima di una decisione propone di nuovo con il suo prossimo numero di round, e così via finché un valore viene deciso. Una realizzazione con i NACK fa la stessa cosa, solo prima.

Senza il timeout l'algoritmo non terminerebbe:

- **Messaggi persi.** Se un \`PREPARE\` o un \`PROMISE\` va perso, il proposer aspetta una maggioranza che non arriva mai. Un perfect link non perde nulla fra due processi corretti, ma i messaggi di un processo che va in crash possono andare persi.
- **Un rivale che va in crash.** Non serve che un messaggio vada perso. Un proposer $p_1$ prepara il round $1$. Un secondo proposer $p_2$ prepara il round $2$, così che ora gli acceptor rifiutano il round $1$, e poi va in crash prima di inviare il suo \`ACCEPT\`. Il round $2$ non verrà mai completato, e l'\`ACCEPT\` di $p_1$ viene ignorato. Ma $p_1$ è corretto, e la termination richiede che decida: deve rinunciare al round $1$ e ricominciare con un round più alto.

### Un acceptor può votare per due valori diversi?

Può. L'handler di \`ACCEPT\` sovrascrive \`vval\`, e ciò che sovrascrive può essere un valore diverso. Si prendano tre acceptor, di cui uno può andare in crash, e due proposer: $p_1$ usa i round dispari e vuole il valore $10$, $p_2$ usa i round pari e vuole il valore $5$.

1. $p_1$ invia \`PREPARE\` con il round $1$, e gli acceptor promettono. $p_1$ invia \`ACCEPT(1, 10)\`, ma arriva solo la copia per $a_1$: $a_1$ vota per $10$ nel round $1$.
2. $p_2$ invia \`PREPARE\` con il round $2$, e riceve le promesse di $a_2$ e $a_3$: una maggioranza in cui nessuno ha votato. Quindi $p_2$ è libero di proporre il proprio valore.
3. $p_2$ invia \`ACCEPT(2, 5)\`. Per $a_1$ il round $2$ è maggiore del suo \`rnd\`, che è $1$: accetta, e il suo voto passa da $10$ nel round $1$ a $5$ nel round $2$.

![Cinque linee di processo: tre acceptor, a1, a2 e a3, e due proposer, p1 con v = 10 e p2 con v = 5. Da p1, alla scritta PREPARE(1), tre frecce vanno agli acceptor e tre frecce tratteggiate tornano indietro. Poi da p1, alla scritta ACCEPT(1, 10), una sola freccia va ad a1, dove è scritta la coppia 1, 10. Poi da p2, in blu, alla scritta PREPARE(2), due frecce vanno ad a3 e ad a2 e due frecce tratteggiate tornano indietro. Infine da p2, alla scritta ACCEPT(2, 5), tre frecce vanno agli acceptor, e la coppia 2, 5 è scritta all'estremità destra della linea di ogni acceptor.](l16-overwrite)
L'esecuzione in un diagramma; le frecce tratteggiate sono le promesse, e una coppia sopra la linea di un acceptor è il suo voto, round e valore. L'acceptor $a_1$ vota due volte: per 10 nel round 1, quando è l'unico a ricevere la proposta di $p_1$, e poi per 5 nel round 2. Le promesse che $p_2$ raccoglie vengono da $a_2$ e $a_3$, che non hanno votato: per questo $p_2$ può proporre il proprio valore.

Qui sovrascrivere è sicuro perché $10$ non è mai stato scelto: aveva votato per lui un solo acceptor su tre. Dal momento in cui due acceptor hanno votato per $5$ nel round $2$, invece, $5$ è scelto, e nessun proposer potrà mai più inviare un valore diverso. È ciò che mostra la dimostrazione.

## La dimostrazione di safety

### Quali proprietà vanno dimostrate?

Si dice che un acceptor ha **votato** per $v$ nel round $i$ quando ha accettato la proposta con round $i$ e valore $v$. Le proprietà da dimostrare sono le tre proprietà di safety del consenso, nei termini di Paxos:

1. Solo un valore che è stato proposto può essere scelto.
2. Viene scelto un solo valore.
3. Solo un valore scelto viene appreso dai learner.

La prima e la terza si leggono nel codice. Un valore entra nel sistema solo con un \`Propose\`: il \`cval\` che un proposer invia è il suo valore oppure un valore trovato in una promessa, cioè un valore che era già in un \`ACCEPT\` precedente. E un learner decide solo quando una coppia è arrivata da $n - f$ acceptor, il che significa che una maggioranza ha votato per quel valore in quel round. La proprietà che ha bisogno di una dimostrazione è la seconda, l'agreement.

Un fatto viene usato dappertutto: **in un round può essere votato un solo valore.** Un numero di round appartiene a un solo proposer, e un proposer, che non è bizantino, in un round invia un solo \`ACCEPT\` con lo stesso valore a tutti. Due messaggi con lo stesso round e due valori diversi non possono esistere.

### Quale affermazione implica che viene scelto un solo valore?

La dimostrazione passa per un'affermazione sui voti:

**Se un acceptor ha votato per il valore $v$ nel round $i$, allora nessun valore $v' \\neq v$ può essere scelto in un round precedente $j < i$.**

Un voto, per così dire, guarda all'indietro: nessuno vota per un valore in un round se un valore diverso è stato scelto, o può ancora essere scelto, in un round precedente. L'agreement ne segue. Sia $v$ scelto nel round $i$ e $v'$ nel round $k$. Se $k = i$ i due valori coincidono, perché un round ha un solo valore. Se $k > i$, qualche acceptor ha votato per $v'$ nel round $k$, e per l'affermazione nessun valore diverso da $v'$ può essere scelto nei round precedenti; ma $v$ è stato scelto nel round $i$, quindi $v = v'$.

Detto in un altro modo: dopo il primo round in cui un valore viene scelto, ogni voto di ogni round successivo è per quel valore, e nessuna maggioranza può formarsi su uno diverso.

### Come si dimostra l'affermazione?

Per induzione sul round $i$. Si parte da un'osservazione: se un acceptor ha votato per $v$ nel round $i$, qualcuno ha inviato un \`ACCEPT\` per il round $i$, e il proposer che l'ha inviato aveva raccolto le promesse di una maggioranza $Q$ degli acceptor per il suo \`PREPARE\` del round $i$. Quelle promesse erano compatibili con $v$: o non riportavano alcun voto, oppure $v$ era il valore del round più grande fra i voti che riportavano.

- **Base ($i = 0$):** non c'è alcun round prima del round $0$, quindi lì non può essere stato scelto nulla.
- **Ipotesi induttiva:** l'affermazione vale per tutti i round minori di $i$.
- **Passo induttivo:** sia $j < i$ il round più grande fra i voti riportati nelle promesse di $Q$. I round prima di $i$ si esaminano in tre gruppi: quelli dopo $j$, il round $j$ stesso, e quelli prima di $j$.

L'esempio della lezione ha quattro acceptor, $i = 8$ e $Q = \\{A_1, A_2, A_3\\}$: il proposer del round $8$ non riceve nulla da $A_4$. Il round più grande nelle promesse è $j = 4$, in cui $A_1$ e $A_3$ hanno votato per $v$, mentre $A_2$ non ha mai votato.

![Una tabella con quattro righe, A1, A2, A3 e A4, e quattro colonne, r=4, r=5, r=6 e r=7. Riga A1: v, poi tre trattini. Riga A2: quattro trattini. Riga A3: v, poi tre trattini. Riga A4: quattro punti interrogativi.](l16-proof-table)
Ciò che il proposer del round 8 sa dopo le promesse di $A_1$, $A_2$ e $A_3$, una colonna per ogni round da $j = 4$ a $i - 1 = 7$. Una $v$ è un voto per $v$. Un trattino significa che l'acceptor non ha votato in quel round e, avendo promesso il round 8, non lo farà mai. Un punto interrogativo significa che non si sa nulla, perché $A_4$ non è in $Q$.

1. **I round da $j + 1$ a $i - 1$ (qui 5, 6 e 7).** Un acceptor vota in round che non decrescono mai, e la sua promessa riporta il suo ultimo voto: quindi $A_1$, $A_2$ e $A_3$ non avevano votato nei round 5, 6 e 7 quando hanno promesso, e dopo la loro promessa per il round $8$ rifiutano quei round. Questi round sono morti su tutto $Q$. Un altro proposer può benissimo aver inviato un \`PREPARE\` per il round $6$, e perfino un \`ACCEPT\`; ma l'unico acceptor che può votarlo è $A_4$, e un acceptor su quattro non è una maggioranza. In generale una maggioranza di voti dovrebbe contenere un membro di $Q$, perché due maggioranze si intersecano. In questi round non può essere scelto alcun valore.
2. **Il round $j$ (qui 4).** $A_1$ potrebbe riportare il valore $10$ e $A_3$ il valore $7$, entrambi per il round $4$? No: un round ha un solo valore. Quindi il valore votato nel round $4$ è uno, è il valore $v$ che il proposer del round $8$ ha preso, ed è l'unico valore che può essere scelto nel round $4$.
3. **I round prima di $j$.** Un acceptor ha votato per $v$ nel round $j$, e $j < i$: a questo voto si applica l'ipotesi induttiva, e dice che nessun valore diverso da $v$ può essere scelto in un round prima di $j$.

Se le promesse non riportano alcun voto ($j = -1$), il primo caso copre tutti i round prima di $i$. Questo completa la dimostrazione. Tutto il lavoro sta nel guardare come è fatta la maggioranza $Q$ del proposer del round $i$; il resto lo fa l'induzione.

## Numeri di round e termination

### Come si dividono i numeri di round fra i proposer?

La dimostrazione si basa sul fatto che un numero di round è usato da un solo proposer. Per garantirlo non serve alcuna comunicazione: i numeri si dividono in anticipo.

- Con due proposer, uno prende i numeri pari e l'altro quelli dispari.
- Con tre proposer, $P_1$ prende $\\{1, 4, 7, 10, \\dots\\}$, $P_2$ prende $\\{2, 5, 8, 11, \\dots\\}$ e $P_3$ prende $\\{3, 6, 9, 12, \\dots\\}$: i numeri il cui resto modulo $3$ è $1$, $2$ e $0$.
- Con $N$ proposer, il proposer $P_k$ prende i numeri che hanno lo stesso resto di $k$ modulo $N$: $$R_k = \\{ r \\in \\mathbb{N} : r \\bmod N = k \\bmod N \\}$$

Due proposer diversi hanno resti diversi, quindi i loro insiemi sono disgiunti; e ogni insieme è infinito, quindi un proposer ha sempre un round più alto a cui passare.

### Che cosa succede se due proposer usano lo stesso numero di round?

Si supponga che un errore faccia partire due proposer con lo stesso round. La risposta della lezione è che si perde la **safety**, con questa esecuzione: tre acceptor, due learner $l_1$ e $l_2$, e due proposer che usano entrambi il round $1$, $p_1$ con il valore $5$ e $p_2$ con il valore $6$.

1. Entrambi i proposer inviano \`PREPARE\` con il round $1$, ed entrambi ricevono le promesse degli acceptor, nessuno dei quali ha votato. Le due richieste non si disturbano, perché nessuno dei due round è più vecchio dell'altro.
2. $p_1$ invia \`ACCEPT(1, 5)\`. Gli acceptor votano per $5$ e inviano \`LEARN\` ai learner: le copie per $l_1$ arrivano, quelle per $l_2$ sono lente. $l_1$ vede una maggioranza per la coppia $(1, 5)$ e decide $5$.
3. $p_2$ invia \`ACCEPT(1, 6)\`. Per gli acceptor il round $1$ è ancora accettabile, perché è uguale al loro \`rnd\`: sovrascrivono il loro voto con $6$ e inviano di nuovo \`LEARN\`. Questa volta arrivano prima le copie per $l_2$: $l_2$ vede una maggioranza per la coppia $(1, 6)$ e decide $6$.

Due learner hanno deciso due valori diversi. Si è rotto il fatto su cui poggia tutta la dimostrazione: in un round viene votato un solo valore.

Un'osservazione sul passo 1. L'acceptor dello pseudo-codice risponde a un \`PREPARE\` solo se il suo round è strettamente maggiore di \`rnd\`: dopo la promessa a $p_1$ il suo \`rnd\` è $1$, e il \`PREPARE\` di $p_2$, che ha lo stesso round, non riceverebbe risposta. Con quel test un acceptor promette un dato round a un solo proposer, e poiché due maggioranze hanno un acceptor in comune, due proposer non possono raccogliere entrambi una maggioranza di promesse per lo stesso round. L'esecuzione qui sopra ha quindi bisogno di acceptor che rispondano anche a un \`PREPARE\` il cui round è uguale a quello che hanno già promesso. Con il test stretto, due proposer con lo stesso round si dividono le promesse, e ciò che rischiano è che nessuno dei due raggiunga una maggioranza.

### Perché la termination non è fra le proprietà dimostrate?

Le tre proprietà sono tutte proprietà di safety. La proprietà di liveness del consenso, la termination, manca, e non si può dimostrare: finché il sistema è asincrono, nulla garantisce che un valore venga scelto (è ciò che dice il risultato FLP). La safety non viene mai violata, quali che siano i ritardi. Il progresso, invece, può essere impedito per sempre dai **dueling proposers** della lezione precedente: un proposer prepara un round, un secondo ne prepara uno più alto e rende inutile il primo, il primo va in timeout e prepara un round ancora più alto, e così via.

### Come fa un leader a ripristinare la termination?

In un sistema sincrono prima o poi i ritardi possono crescere e diminuire per un tempo arbitrariamente lungo, ma da un certo istante in poi restano sotto un limite. Per fare progressi da lì in avanti, i proposer usano l'eventual leader detector $\\Omega$ della lezione 6:

- Solo un proposer che $\\Omega$ indica come leader esegue l'algoritmo, con il suo \`PREPARE\` e il suo \`ACCEPT\`.
- Finché il sistema è asincrono $\\Omega$ può sbagliare. Può indicare come leader due, tre o tutti i proposer nello stesso momento, e questi si scavalcano come fanno i dueling proposers.
- Una volta che il sistema è diventato sincrono, $\\Omega$ indica a tutti lo stesso unico leader. Un proposer che è solo non può essere scavalcato, perché nessun altro prepara un round più alto: completa le due fasi, e un valore viene scelto.

È anche per questo che il limite sui ritardi conta: è ciò che permette di eleggere un solo leader.

## Esercizi su Paxos

### Due minoranze hanno votato per due valori diversi: un round successivo può far accettare un terzo valore?

Si supponga che, fra $n$ acceptor, un proposer $P_1$ faccia votare a $n/2 - 1$ acceptor il valore $3$ nel round $j$, un proposer $P_2$ faccia votare ad altri $n/2 - 1$ acceptor il valore $42$ nel round $j + 1$, e gli acceptor rimanenti non ricevano alcuna proposta. Nessun valore è stato scelto. Un altro proposer può, in un round successivo $j + k$, far accettare a un acceptor il valore $7$? Nei numeri della lezione gli acceptor sono dieci: quattro votano per $3$ nel round $1$, quattro votano per $42$ nel round $2$, e la domanda riguarda il round $5$.

Un proposer invia un \`ACCEPT\` con un valore suo solo se tutte le promesse della sua maggioranza non riportano alcun voto. Viene la tentazione di costruire un'esecuzione del genere giocando con il tempo: un numero di round non è un istante, quindi il \`PREPARE\` del round $5$ potrebbe raggiungere gli acceptor presto, prima che votino, e trovarli vuoti. L'osservazione è giusta in generale, e l'esercizio successivo è costruito su di essa, ma qui non funziona:

- Un acceptor che promette il round $5$ **prima** di votare rifiuterà poi le proposte dei round $1$ e $2$: non può più essere uno degli otto acceptor che votano per $3$ o per $42$.
- Quindi ogni acceptor della maggioranza del round $5$ che vota in quei round ha votato **prima** della sua promessa, e la promessa riporta il voto.
- Gli acceptor che non votano mai sono due su dieci, e la maggioranza ne richiede sei: almeno quattro dei suoi membri riportano un voto.

Il proposer del round $5$ deve perciò proporre $42$ oppure $3$: $42$ se almeno una delle promesse riporta il voto del round $2$, e $3$ altrimenti. Nessun acceptor può accettare $7$ in quel round. Un valore che qualcuno ha accettato non si può ignorare, anche se non è mai stato scelto.

### Una maggioranza ha accettato una proposta: un acceptor può ancora accettare un valore diverso?

Un cluster ha cinque acceptor, e a un istante $t$ tre di loro hanno accettato la proposta con round $6$ e valore $x$. È possibile che a un istante successivo $t' > t$ qualche acceptor accetti un valore diverso $y$? Se lo è, si mostri un'esecuzione; se non lo è, si dica quale regola dell'algoritmo lo impedisce.

Quasi tutti rispondono che non è possibile: una volta che un valore è scelto, in un round successivo non si può proporre un valore diverso. Ma la regola parla di **round** successivi, e la domanda di un **istante** successivo. È possibile, con una proposta di un round **più vecchio** che è ancora in viaggio:

1. Un proposer $p$ invia \`PREPARE\` con il round $5$ e riceve le promesse di $a_3$, $a_4$ e $a_5$, nessuno dei quali ha votato. Invia \`ACCEPT(5, y)\`, e il messaggio è lento.
2. Un proposer $q$ invia \`PREPARE\` con il round $6$ e riceve le promesse di $a_1$, $a_2$ e $a_3$. D'ora in poi il round $5$ è morto su questi tre acceptor. $q$ invia \`ACCEPT(6, x)\`, e $a_1$, $a_2$ e $a_3$ lo accettano: all'istante $t$ il valore $x$ è scelto.
3. All'istante $t' > t$ l'\`ACCEPT(5, y)\` raggiunge $a_4$, che ha promesso il round $5$ e non ha visto nulla di più recente: lo accetta, e scrive $y$ nella sua memoria.

![Sette linee di processo: un proposer q in alto, cinque acceptor da a1 ad a5, e un proposer p in basso. Da p, alla scritta PREPARE(5), tre frecce vanno ad a5, a4 e a3, e tre frecce tratteggiate tornano indietro. Poi da p, alla scritta ACCEPT(5, y), parte una sola lunga freccia verso a4. Intanto da q, in blu, alla scritta PREPARE(6), tre frecce vanno ad a1, a2 e a3 e tre frecce tratteggiate tornano indietro; poi da q, alla scritta ACCEPT(6, x), tre frecce vanno ad a1, a2 e a3, ognuno dei quali riceve la coppia 6, x. Una linea verticale tratteggiata segna l'istante t. Alla sua destra la lunga freccia da p raggiunge a4, in un punto segnato t', dove è scritta la coppia 5, y.](l16-old-round)
L'esecuzione in un diagramma; le frecce tratteggiate sono le promesse, e una coppia sopra la linea di un acceptor è il suo voto. I numeri di round dicono una cosa e l'orologio un'altra: il round 5 è più vecchio del round 6, ma il suo \`ACCEPT\` arriva ad $a_4$ all'istante $t'$, dopo l'istante $t$ in cui tre acceptor hanno votato per $x$ nel round 6. L'acceptor $a_3$ ha promesso entrambi i round, prima il 5 e poi il 6: è l'acceptor che le due maggioranze hanno in comune, e rifiuterebbe la proposta vecchia.

Nulla viene violato. Accettare non è scegliere: $y$ ha i voti di una minoranza, $a_4$ e al più $a_5$, e non potrà mai raggiungere una maggioranza, perché $a_1$, $a_2$ e $a_3$ rifiutano il round $5$. In un sistema asincrono una parte degli acceptor può restare in un round vecchio; ciò che conta è che sia una minoranza.

Il trucco funziona solo con un round più vecchio. Un proposer che volesse far accettare $y$ nel round $7$ avrebbe prima bisogno delle promesse di una maggioranza per il round $7$, e qualunque maggioranza contiene uno dei tre acceptor che accettano $x$ nel round $6$. Se quell'acceptor ha già votato, la sua promessa riporta $x$, e il proposer deve proporre $x$. Se non ha ancora votato, dopo la promessa rifiuta il round $6$, e allora non è uno dei tre che accettano $x$. La risposta "non è possibile, perché il valore è scelto" è ragionevole ma incompleta: dimentica le proposte vecchie.

### Che cosa cambia se i numeri di round sono coppie ordinate prima per l'identificatore del proposer?

Invece di dividere gli interi secondo i resti, ogni proposer marchi i suoi round con una coppia $(\\mathit{id}, c)$, dove $\\mathit{id}$ è il suo identificatore e $c$ è un contatore locale che incrementa a ogni tentativo: il proposer $1$ usa $(1, 1), (1, 2), (1, 3), \\dots$, il proposer $2$ usa $(2, 1), (2, 2), (2, 3), \\dots$, e così via. Due coppie si confrontano prima sull'identificatore, e sul contatore solo quando gli identificatori sono uguali: $$(\\mathit{id}_1, c_1) > (\\mathit{id}_2, c_2) \\iff (\\mathit{id}_1 > \\mathit{id}_2) \\lor (\\mathit{id}_1 = \\mathit{id}_2 \\land c_1 > c_2)$$ Per esempio $(3, 2) > (1, 3)$, perché $3 > 1$. Che cosa succede alla safety e alla liveness?

- **La safety è preservata.** Le coppie di due proposer diversi sono diverse, perché differiscono nella prima componente, e due coppie qualunque si possono confrontare. La dimostrazione non ha usato altro, dei numeri di round: che sono unici, e totalmente ordinati.
- **La liveness è persa, e per sempre.** Il primo round del proposer con l'identificatore più grande è maggiore di ogni round di ogni altro proposer: con dieci proposer, $(10, 1) > (1, c)$ per ogni $c$. Si supponga che questo proposer invii il suo \`PREPARE\` a una maggioranza e poi vada in crash. Gli acceptor hanno promesso il round $(10, 1)$, e ogni \`PREPARE\` degli altri proposer viene rifiutato, quale che sia il loro contatore: nessuna proposta verrà mai più accettata. Il crash di un solo proposer blocca l'intero sistema per sempre, anche dopo che è diventato sincrono.

Con gli interi divisi secondo i resti, o con coppie confrontate prima sul contatore come nella lezione precedente, questo non può succedere: ogni proposer può sempre prendere un round maggiore di uno qualunque dato.

## Un esercizio finale sui registri

### Una scrittura può avere effetto dopo che il suo scrittore è andato in crash?

La lezione si chiude con un esercizio sui registri del tipo risolto nella lezione 11, in cui uno scrittore esegue \`write(8)\`, \`write(1)\` e \`write(5)\` e va in crash durante l'ultima. Un punto della sua soluzione merita di essere conservato. Si supponga che alcune letture restituiscano $1$ e un'altra lettura restituisca $5$, e che nessuna lettura che restituisce $1$ cominci dopo la fine della lettura che restituisce $5$. L'esecuzione è linearizzabile: prima vengono le letture che restituiscono $1$, poi il punto di linearizzazione di \`write(5)\`, poi la lettura che restituisce $5$. Se le letture che restituiscono $1$ sono invocate dopo il crash, il punto di linearizzazione di \`write(5)\` cade dopo il crash del suo scrittore.

Non c'è nulla di strano. Una scrittura interrotta da un crash non ritorna mai, quindi è concorrente con ogni operazione che segue, e può avere effetto in qualunque momento successivo, oppure mai. In Read-Impose Write-All e in Read-Impose Write-Majority (lezioni 12 e 13) è letteralmente ciò che succede. Una lettura ha due fasi: nella prima può trovare il valore $5$, con il timestamp più alto, su un processo che lo scrittore ha raggiunto prima di andare in crash; nella seconda, la fase di impose, scrive quel valore sugli altri processi, e solo allora lo restituisce. È il lettore che completa la scrittura, che ha effetto quando il lettore impone il suo valore: dopo la morte dello scrittore.
`;export{e as default};