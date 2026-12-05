var e=`## Why replicas need a total order

### What goes wrong when replicas apply the same operations in different orders?

Causal broadcast (lecture 9) orders only the messages that are causally related, and it leaves each process free to deliver concurrent messages in any order. Lecture 10 showed with a bank account that this is not enough when the operations do not commute, and it gave the specification of total order broadcast; the algorithm was postponed, because it needs consensus. This lecture gives the algorithm. It starts again from the problem, with the example of the slides.

Three replicas keep a copy of the same counter, initially $1$. Two clients send one operation each to all the replicas:

- **Operation A** (client 1): multiply the counter by $5$.
- **Operation B** (client 2): subtract $5$ from the counter.

The two operations are concurrent, and their messages travel at different speeds. Replicas 1 and 2 receive A and then B; replica 3 receives B and then A:

- Replicas 1 and 2: $1 \\times 5 = 5$, then $5 - 5 = 0$.
- Replica 3: $1 - 5 = -4$, then $-4 \\times 5 = -20$.

![Two clients on the left and three servers on the right, labelled REPLICA 1, REPLICA 2 and REPLICA 3. Next to Client 1 the text Operation A: counter*5, next to Client 2 the text Operation B: counter-5. Three arrows go from each client to the three replicas. Under replica 1 and under replica 2 the text Counter=0, under replica 3 the text Counter=-20.](l17-counter-replicas)
The example as drawn in the slides: each client sends its operation directly to the three replicas, and each message takes its own time. Replicas 1 and 2 end with the counter at $0$, replica 3 at $-20$.

The value of the counter is now undefined: a client that asks replica 1 obtains $0$, and one that asks replica 3 obtains $-20$. Taking the value held by most replicas is a fragile remedy: here it gives $0$, but if replica 1 or replica 2 crashes, one copy says $0$, the other says $-20$, and no majority is left.

Neither value is wrong in itself. If every replica applies A and then B, all of them end at $0$; if every replica applies B and then A, all of them end at $-20$. Both are legitimate states of the counter, because the two operations are concurrent and either of them may come first. What is not acceptable is that some replicas are in one state and some in the other: the replicas of a data structure must always be consistent with one another.

### How does total order broadcast solve the problem, and what does it leave open?

The clients do not send their operations directly to the replicas: each client hands its operation to a total order broadcast, and each replica applies the operations in the order in which the broadcast delivers them. The order is the same at every replica, so all the replicas go through the same sequence of states.

![The same two clients and three replicas, without the arrows. Each client and each replica has a box labelled TO BROADCAST. Next to each replica the list Operation A, Operation B, and the text Counter=0.](l17-counter-tob)
The same system with a total order broadcast between the clients and the replicas: the boxes labelled TO BROADCAST, one at each client and at each replica. Here the broadcast delivers A and then B at every replica, and the three counters are at $0$.

Two things are not promised:

- **Which order.** The broadcast may deliver A before B, or B before A: it guarantees only that the choice is the same for everybody.
- **When.** The specification does not mention time. It does not say, for instance, that at time 10 both operations have been delivered everywhere: a guarantee of this kind needs a synchronous system, and it is not part of the course. At a given instant one replica may have applied both operations (counter $0$) and another one only the first (counter $5$). What is guaranteed is that the replicas that do not crash converge: sooner or later the second replica delivers B too, and it reaches $0$.

This temporary difference is not an obstacle to the main use of total order broadcast, the replicated state machine of the next lectures, which implements any data structure on a set of replicas. The reads can be sent through the total order broadcast like every other operation: a replica then answers a read only after applying all the operations that precede it in the order, and every replica answers it from the same state.

## The specification of total order broadcast

### Which kinds of properties make up a specification of total order?

A specification of total order broadcast is usually made of four properties:

- **Validity:** the messages broadcast by correct processes are eventually delivered, at least by the correct processes.
- **Integrity:** no spurious message and no duplicate is delivered.
- **Agreement:** the processes, at least the correct ones, deliver the same set of messages.
- **Order:** the processes, at least the correct ones, that deliver the same messages deliver them in the same order.

Validity and integrity are those of all the broadcasts of the course. Agreement and order can each be stated in two forms, **non-uniform** or **uniform**, and different choices give different specifications. A non-uniform property constrains the correct processes only. A uniform property also takes into account what a faulty process did before crashing: the events that occurred at any process restrict what the correct processes must do. It is the same difference that separates regular reliable broadcast from uniform reliable broadcast (lecture 8).

### What are the interface and the properties of regular total order broadcast?

The module of the book (Module 6.1) has the instance name \`tob\` and two events:

- **Request** \`< tob, Broadcast | m >\`: broadcasts a message $m$ to all processes.
- **Indication** \`< tob, Deliver | p, m >\`: delivers a message $m$ broadcast by process $p$.

Its properties are the ones already listed in lecture 10:

- **TOB1 (validity):** if a correct process $p$ broadcasts a message $m$, then $p$ eventually delivers $m$.
- **TOB2 (no duplication):** no message is delivered more than once.
- **TOB3 (no creation):** if a process delivers a message $m$ with sender $s$, then $m$ was previously broadcast by process $s$.
- **TOB4 (agreement):** if a message $m$ is delivered by some correct process, then $m$ is eventually delivered by every correct process.
- **TOB5 (total order):** let $m_1$ and $m_2$ be any two messages, and suppose $p$ and $q$ are any two correct processes that deliver $m_1$ and $m_2$. If $p$ delivers $m_1$ before $m_2$, then $q$ delivers $m_1$ before $m_2$.

The first four are the properties of regular reliable broadcast. TOB1 speaks of the sender alone, but together with TOB4 it implies that every correct process delivers the message. TOB5 is the new property. This version is called regular, or non-uniform, because TOB4 and TOB5 concern correct processes only: a process that is going to crash may deliver, before crashing, messages that nobody else delivers, or the same messages in another order.

### Why is a property about two messages enough to order whole sequences?

TOB5 is stated for a pair of messages, but it fixes the order of the entire sequence. Suppose that a correct process $p$ delivers five messages in the order $m_1, m_2, m_3, m_4, m_5$, and that another correct process $q$ delivers the same messages in a different order, for instance $m_1, m_3, m_2, m_4, m_5$. Two different orderings of the same messages always contain two messages in opposite order: here $p$ delivers $m_2$ before $m_3$, and $q$ delivers $m_3$ before $m_2$. This pair violates TOB5. So, if no pair is violated, the correct processes deliver exactly the same sequence.

### What changes in uniform total order broadcast?

In the uniform module (Module 6.2, instance \`utob\`) the events and the first three properties are the same. Agreement and total order are extended to the processes that crash:

- **UTOB4 (uniform agreement):** if a message $m$ is delivered by some process (whether correct or faulty), then $m$ is eventually delivered by every correct process.
- **UTOB5 (uniform total order):** let $m_1$ and $m_2$ be any two messages, and suppose $p$ and $q$ are any two processes that deliver $m_1$ and $m_2$ (whether correct or faulty). If $p$ delivers $m_1$ before $m_2$, then $q$ delivers $m_1$ before $m_2$.

Agreement is a constraint on sets of messages. Let $M$ be the set of messages delivered by the correct processes, which is the same for all of them, and let $M_p$ be the set delivered by a faulty process $p$ before its crash:

- with uniform agreement, $M_p \\subseteq M$: the faulty process may miss some messages, but it never delivers a message that the correct processes do not deliver;
- with non-uniform agreement, $M_p$ may contain messages that are not in $M$.

![Two panels. On the left, Uniform Agreement (UA): If a process (correct or not) TODelivers a message m, then all correct processes will eventually TODeliver m. On the right, Non Uniform Agreement (NUA): If a correct process TODelivers a message m, then all correct processes will eventually TODeliver m. Under each text an execution with three processes, where a thick arrow is a delivery: p1 delivers m4, m2, m3 and m1, p2 delivers m1, m2, m3 and m4, and the line of p3 ends with a burst. On the left p3 delivers m1, m4 and m3, and a red cross is drawn on its m2. On the right p3 delivers m1, m5, m4 and m3, and its m5 is circled in red.](l17-agreement)
The two forms of agreement in the slides, which write TODeliver for the delivery of the total order broadcast; a thick arrow is a delivery, and the burst is the crash of $p_3$. The correct processes $p_1$ and $p_2$ deliver $M = \\{m_1, m_2, m_3, m_4\\}$. On the left $p_3$ never delivers $m_2$ (the red cross) and delivers nothing outside $M$: uniform agreement holds. On the right $p_3$ delivers $m_5$ (circled), which no correct process delivers: only non-uniform agreement allows it. The two correct processes deliver the four messages in two different orders on purpose: agreement constrains the sets, and the order is the matter of the other property.

Agreement says nothing about the order, in either form. It is uniform total order that constrains the order in which a faulty process delivers what it delivers. Read literally, UTOB5 speaks only of pairs of messages that both processes deliver, so it does not forbid a faulty process to skip a message. The algorithm of this lecture gives more than that: when it is built on uniform consensus, what a faulty process delivers before crashing is a prefix of the sequence delivered by the correct processes, without holes.

### Is a total order broadcast also a FIFO broadcast, or a causal broadcast?

No. Total order requires that everybody delivers the messages in the same order, and it says nothing about which order that is: as lecture 10 explained, total order is orthogonal to FIFO order and to causal order. To see that the answer cannot be yes, take any total order broadcast algorithm and replace its ordering rule with one that, on purpose, reverses the FIFO order or the causal order: every process still delivers the same sequence, so the algorithm is still a total order broadcast, and it is neither FIFO nor causal. The algorithm of this lecture, as it is, can already deliver two messages of the same sender in the opposite order, as its execution will show.

## The consensus-based algorithm

### On which abstractions is the algorithm built?

The algorithm uses two abstractions as black boxes: a regular reliable broadcast, and consensus, of which it uses many instances.

![A box labelled Total Order Broadcast. Above it, an arrow TOBroadcast(m) coming in and an arrow TODeliver(sm, m) going out. Below it two boxes: Reliable Broadcast, joined by an arrow rbBroadcast(m) going down and an arrow rbDeliver(sm, m) going up, and Consensus, joined by an arrow propose(sn, list) going down and an arrow decide(sn, list) going up.](l17-stack)
The modules of the algorithm, with the names of the slides. In the events of the two broadcasts $s_m$ is the sender of the message $m$. The events of consensus carry two arguments: the first one, $s_n$, identifies the instance of consensus, that is, the round, and the second one is the set of messages that is proposed or decided.

Each abstraction has one task:

- **Reliable broadcast disseminates.** A process that wants to broadcast a message sends it to everybody with the reliable broadcast, so that every correct process eventually knows it.
- **Consensus orders.** The processes run a sequence of instances of consensus, one per **round**. In each round every process proposes the set of the messages that it has received and not yet delivered; consensus chooses one of the proposed sets, the same for everybody; each process sorts the chosen set with a deterministic rule and delivers its messages in that order.

The instances of consensus are independent of one another. To keep them apart it is enough to write the round number in every message of the consensus algorithm: the messages that carry the number 1 are handled by instance 1, those with the number 2 by instance 2, and the two instances never talk to each other.

In the previous lectures the values proposed to consensus were numbers, and here they are sets of messages. It makes no difference: consensus does not look inside its values, and any value stored in a computer, a set included, is a string of bits, that is, a number.

### What is the pseudocode of the algorithm?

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

### What do the variables and the handlers of the algorithm do?

The state of a process is made of four variables:

- \`unordered\` is the set of the messages that have been received and that do not have a position in the order yet. Each message is stored with its original sender, as a pair $(p, m)$. It plays the role of the set of pending messages of the other broadcasts.
- \`delivered\` is the set of the messages already delivered. It is used to avoid duplicates. The code adds to it the pairs of \`decided\`, and the test \`m ∉ delivered\` is to be read on the message of each pair.
- \`round\` is the number of the current round, that is, of the instance of consensus that the process is running or is about to start.
- \`wait\` is a guard: it is \`TRUE\` while the instance of the current round is running, so that the process proposes only once per round.

The handlers are four:

1. **Broadcast.** To broadcast $m$ in total order, the sender only triggers the reliable broadcast of $m$. This step disseminates the message in the system.
2. **Delivery from the reliable broadcast.** The message cannot be delivered to the upper layer right away: if another process is broadcasting a second message at the same time, some processes would receive the two messages in one order and some in the other. The message is put in \`unordered\`, together with its sender, unless it has already been delivered.
3. **Proposal.** When \`unordered\` is not empty and no instance is running, the process sets \`wait\` to \`TRUE\`, starts the instance of the current round and proposes its whole set \`unordered\`.
  - The rounds are started locally, so the processes are not synchronized: a fast process may be in round 2 while a slow one is still in round 1, as in Hierarchical Consensus.
  - The condition of this handler is not a message but a predicate on the local state. When the predicate becomes true the handler is enabled, and the scheduler decides when it actually runs: in the meantime other messages may arrive, so the proposed set may contain one message or many. What matters is that each handler is atomic.
4. **Decision.** When the instance of the current round decides, the process receives the set \`decided\`. By the agreement of consensus, this set is the same at all the correct processes. The process sorts it with the deterministic function \`sort\` and delivers its messages in the resulting order; then it adds them to \`delivered\`, removes them from \`unordered\`, moves to the next round and sets \`wait\` to \`FALSE\`.
  - Any deterministic function can be used as \`sort\`, as long as all the processes use the same one. The messages can be sorted by the identifier of their sender and, among the messages of the same sender, by their content; or by their content alone. The content can always be compared, because a message is a string of bits, and a string of bits can be read as a number.
  - Since the set and the sorting rule are the same for everybody, all the correct processes deliver the messages of a round in the same order.
  - In general \`decided\` is different from the local set \`unordered\`, because consensus may have chosen the proposal of another process. A message that is in \`unordered\` and not in \`decided\` stays where it is, and it will be proposed again in the next round. A message that is in \`decided\` and that the process has not received yet is delivered all the same; when the reliable broadcast delivers it, later, the test on \`delivered\` discards it.
  - If \`unordered\` is still not empty after the decision, the process starts the next round at once.

A process whose set \`unordered\` is empty does not propose. This is not a problem. The message that made another correct process propose travels with the reliable broadcast, so sooner or later it reaches this process too. Either the process has decided in the meantime, since in the consensus algorithms of the course a process can decide a value proposed by the others, or the message enters its \`unordered\`, and the process proposes as well.

### How does an execution of the algorithm proceed?

The example of the slides has four processes. Process $p_1$ broadcasts $m_1$ and process $p_4$ broadcasts $m_2$, at about the same time. The reliable broadcast delivers the two messages at different times at different processes; in particular $m_1$ is very slow towards $p_2$.

1. **First proposals.** When the first instance of consensus is started, the sets \`unordered\` are $\\{m_1\\}$ at $p_1$, $\\{m_2\\}$ at $p_2$, $\\{m_1\\}$ at $p_3$ and $\\{m_1, m_2\\}$ at $p_4$. Each process proposes its own set.
2. **First decision.** Consensus may return any of the three proposed sets. Suppose that it returns $\\{m_1\\}$: all the processes deliver $m_1$, add it to \`delivered\` and remove it from \`unordered\`. Process $p_2$ delivers $m_1$ even though the reliable broadcast has not brought it there yet. Message $m_2$ has lost this round: it stays in \`unordered\` at the processes that have it, and in the meantime it reaches the others.

![Two diagrams, one above the other, with four process lines from p1 to p4. In both p1 broadcasts m1 and p4 broadcasts m2, with arrows to all the processes; the arrow of m1 towards p2 is much longer than the others. Above: a dashed vertical line crosses the four lines, and on each line a box contains a set: m1 at p1, m2 at p2, m1 at p3, and m1, m2 at p4. A note says: Each process proposes its unordered buffer. Below: the box of every process contains m1, and next to it a thick blue arrow points upwards. A note says: Consensus return m1 and all processes deliver m1.](l17-example-round1)
The first round as drawn in the slides. Above, the first instance of consensus starts at the dashed line, and the box of each process is the set \`unordered\` that it proposes. Below, consensus has returned $\\{m_1\\}$, written in the boxes, and every process delivers $m_1$ (the thick blue arrows): also $p_2$, where the long arrow of $m_1$ has not arrived yet.

3. **Second proposals.** Process $p_2$ broadcasts a new message, $m_3$, and a little later $p_3$ broadcasts $m_4$. When the second instance starts, the sets \`unordered\` are $\\{m_2, m_3\\}$ at $p_1$ and at $p_2$, and $\\{m_2\\}$ at $p_3$ and at $p_4$.
4. **Second decision.** Suppose that consensus returns $\\{m_2, m_3\\}$. Every process sorts the set in the same way, here $m_2$ before $m_3$, and delivers $m_2$ and then $m_3$.
5. **A late message.** When $m_1$ finally reaches $p_2$ through the reliable broadcast, it is already in \`delivered\`, and $p_2$ discards it. Message $m_4$ is still in \`unordered\`: a third round will order it.

![The same four process lines, one diagram above the other. In both, each line has a thick blue arrow where m1 was delivered, p2 broadcasts m3 and p3 broadcasts m4. Above: a thin vertical line crosses the four lines after the broadcast of m3, and on each line a box contains a set: m2, m3 at p1 and at p2, m2 at p3 and at p4. Two notes say: An instance of consensus is triggered, and Each process proposes its unordered buffer. Below: the boxes are empty, and after the thin line each process has two more thick blue arrows. A note says: Consensus return m2, m3 and all processes deliver m2 and then m3. The long arrow of m1 reaches p2 after these two arrows.](l17-example-round2)
The second round. Above, the second instance starts at the thin vertical line, with the proposals written in the boxes: $m_3$ has reached $p_1$ and not yet $p_3$ and $p_4$, and $m_4$ is broadcast after the start, so it is in no proposal. Below, consensus has returned $\\{m_2, m_3\\}$, and every process delivers $m_2$ and then $m_3$ (the two new blue arrows); the slide leaves the boxes empty, and it draws the broadcast of $m_4$ further to the right, to make room for the arrows. The long arrow of $m_1$ reaches $p_2$ only now.

The order produced by the algorithm has nothing to do with the order in which the messages were broadcast. Suppose that $m_1$ and $m_2$ had been broadcast by the same process, $m_1$ first: if $m_2$ travels faster, the first instance of consensus can decide $\\{m_2\\}$, and every process delivers $m_2$ before $m_1$. The order is total, and it violates FIFO order, hence also causal order.

### Why is every message of a correct sender delivered sooner or later?

A message can lose a round, as $m_2$ did in the example, and nothing in the code seems to prevent it from losing every round. The reliable broadcast prevents it.

Let $m$ be a message broadcast by a correct process, in a system with four processes where the other processes keep broadcasting messages of their own. The reliable broadcast brings $m$ to the correct processes one after the other.

1. When only one process has $m$ in \`unordered\`, only one proposal contains $m$: consensus may choose another proposal, and $m$ is not delivered.
2. The process keeps $m$ in \`unordered\`, and it proposes it again in the next round. In the meantime $m$ has reached a second process: two proposals contain $m$, and consensus may still choose a third one.
3. The same can happen with three proposals out of four.
4. When all the processes have $m$ in \`unordered\`, every proposal contains $m$. By the validity of consensus the decision is one of the proposed sets, so whatever set is chosen, it contains $m$: the message is delivered.

The general argument is the same. If $m$ is never chosen, it never leaves \`unordered\`; by the validity and the agreement of the reliable broadcast every correct process receives it; and once the faulty processes have crashed, all the proposals of a round come from correct processes and contain $m$. The same argument shows that the algorithm cannot block with a single process that proposes while the others have nothing to propose: a message that is in \`unordered\` at a correct process sooner or later is in \`unordered\` at all of them.

## The proof of correctness

### Why are no creation and no duplication satisfied?

**No creation.** A message can enter the algorithm at two points only.

- At the delivery from the reliable broadcast. An invented message here would violate the no creation property of the reliable broadcast.
- In the set \`decided\` returned by consensus. By the validity of consensus the decided set was proposed by some process, and a process proposes its set \`unordered\`, which contains only messages delivered by the reliable broadcast.

**No duplication.** Suppose by contradiction that a process delivers a message $m$ twice.

1. It cannot happen in the same round: \`decided\` is a set, and a set does not contain the same element twice.
2. So $m$ is in the decided sets of two different rounds, $r$ and $r'$ with $r' > r$.
3. By the validity of consensus, the set decided in round $r'$ was proposed by some process $p$: at the beginning of its round $r'$, process $p$ had $m$ in \`unordered\`.
4. But $p$ went through round $r$ before round $r'$, and at the end of round $r$ it put $m$ in \`delivered\` and removed it from \`unordered\`. To propose $m$ in round $r'$ it must have inserted it again in between.
5. This is impossible: the insertion in \`unordered\` is guarded by the test on \`delivered\`.

Step 4 takes for granted that $p$ decided in round $r$ the same set as the process that delivers $m$. This is true if $p$ is correct, or if the consensus is uniform.

### Why is agreement satisfied?

Suppose that a correct process $p_0$ delivers $m$ in round $r$. Then $m$ is in the set decided by the instance of consensus of round $r$. If another correct process $p_1$ did not have $m$ in its decided set of round $r$, two correct processes would have decided two different sets in the same instance, against the agreement of consensus. So $m$ is in the decided set of round $r$ of every correct process, and every correct process delivers it.

### Why is total order satisfied?

Take two messages $m$ and $m'$ and two correct processes that deliver both. There are two cases.

- **The two messages are delivered in the same round.** By the agreement of consensus the decided set of that round is the same at the two processes, so both messages are delivered in that round at both. Their order is fixed by the function \`sort\`, which is deterministic: it is the same at the two processes.
- **The two messages are delivered in two different rounds**, $m$ in round $r$ and $m'$ in round $r' > r$ at one of the processes. By the agreement of consensus the other process also delivers $m$ in round $r$ and $m'$ in round $r'$. Each process goes through the rounds in increasing order, so both deliver $m$ before $m'$.

Within a round the order is decided by the sorting function; across rounds, by consensus.

## Variations of the algorithm

### Why does the algorithm need a broadcast at all?

A reliable broadcast costs at least $N$ messages for each message, and up to $N^2$ with the eager algorithm. Consider this modification, meant to save them: when a process wants to broadcast $m$, it does not send $m$ to anybody; it puts the pair $(\\mathit{self}, m)$ directly in its own set \`unordered\`. The set is proposed to consensus, and consensus, which communicates behind the scenes, will make the message known to everybody when it decides.

The modified algorithm does not lose messages: a proposal that is not chosen stays in \`unordered\` and is proposed again. But it violates validity, even without any crash. Two processes are enough:

1. $p_1$ wants to broadcast $m_1$ and $p_2$ wants to broadcast $m_2$. In round 1 $p_1$ proposes $\\{m_1\\}$ and $p_2$ proposes $\\{m_2\\}$. Consensus chooses $\\{m_2\\}$: both deliver $m_2$.
2. In round 2 $p_1$ proposes $\\{m_1\\}$ again. In the meantime $p_2$ wants to broadcast $m_3$, and it proposes $\\{m_3\\}$. Consensus chooses $\\{m_3\\}$.
3. In round 3 $p_1$ proposes $\\{m_1\\}$ and $p_2$ proposes $\\{m_4\\}$, and so on.

Nothing forces consensus to choose, sooner or later, the proposal of the process that always proposes the same set: the number of rounds that $m_1$ has to wait is unbounded, and it may be infinite. Process $p_1$ is correct, and it never delivers its own message.

With the broadcast, the first thing that $p_1$ does is to tell everybody to put $m_1$ in their proposals. The broadcast may take long, but it reaches $p_2$; from then on $p_2$ also proposes sets that contain $m_1$, for instance $\\{m_1, m_{600}\\}$, and whichever proposal consensus chooses, it contains $m_1$. This is the argument seen above for validity: the purpose of the broadcast is to guarantee that there will be a round in which every proposal contains the message. If $m_1$ is lucky and it is chosen before that round, it is delivered earlier, and when the broadcast delivers it later, the test on \`delivered\` discards it.

### Is the algorithm still correct with a best-effort broadcast instead of the reliable broadcast?

With a best-effort broadcast, a message whose sender crashes during the broadcast may reach some processes and not the others. Suppose that $m_1$ is in \`unordered\` at some correct processes and that it will never arrive at the others. The proposals that contain $m_1$ may lose every round, so $m_1$ may never be delivered; or one of them may be chosen at some round.

- If $m_1$ is never delivered, no property is violated. Validity protects only the messages of correct senders, and a message that reaches only a part of the correct processes has a faulty sender: with a correct sender, the best-effort broadcast reaches all the correct processes, and the argument for validity applies as before.
- If a set that contains $m_1$ is decided, every correct process delivers $m_1$, including those that never received it: the deliveries follow the decided sets, not the broadcast. Agreement is guaranteed by consensus.

So, at least from this point of view, replacing the reliable broadcast with a best-effort broadcast does not violate any property: what the algorithm needs from the broadcast is that the messages of the correct senders reach all the correct processes.

### Which total order does the algorithm implement, with uniform or non-uniform consensus and broadcast?

The proofs above concern correct processes, so they establish the regular specification. Whether the algorithm also satisfies the uniform one depends on its two building blocks, and the answer is that only consensus matters:

| Reliable broadcast | With uniform consensus | With non-uniform consensus |
|---|---|---|
| Uniform | uniform total order | non-uniform total order |
| Non-uniform (regular) | uniform total order | non-uniform total order |

**Non-uniform consensus.** In a non-uniform consensus a process that is going to crash may decide a value different from the one decided by the correct processes. In Hierarchical Consensus, for instance, the first leader decides its own proposal, and if it crashes before its decision reaches anybody, the next leader makes the others decide another value. Consider an execution with three processes, where $p_1$ is the faulty one:

1. $p_1$ broadcasts $m_1$ and $p_2$ broadcasts $m_2$. Message $m_2$ is fast and reaches everybody; $m_1$ is slow, and for the moment only $p_1$ has it.
2. Round 1 starts: $p_1$ proposes $\\{m_1, m_2\\}$, while $p_2$ and $p_3$ propose $\\{m_2\\}$.
3. $p_1$ decides its own proposal, sorts it, delivers $m_1$ and then $m_2$, and crashes.
4. $p_2$ and $p_3$ have not seen the decision of $p_1$. They complete the instance on their own and decide $\\{m_2\\}$: both deliver $m_2$.
5. In the meantime $m_1$ has reached $p_2$ and $p_3$, too late to be in their proposals of round 1. In round 2 both propose $\\{m_1\\}$, and they deliver $m_1$.

![Three process lines. p2 broadcasts m2, and two short arrows bring it to p1 and to p3. Then p1 broadcasts m1, in blue: its two arrows are long, and they reach p2 and p3 much later. A dashed vertical line marked round 1 crosses the three lines; next to it the set m1, m2 at p1, and the set m2 at p2 and at p3. On p1 two red arrows point upwards, marked m1 and m2, and right after them the line ends with a star. Later, on p2 and on p3, an arrow points upwards, marked m2. A second dashed line, marked round 2, crosses only p2 and p3, with the set m1 next to it on both; then on each of the two an arrow points upwards, marked m1.](l17-non-uniform)
The execution as a diagram; the set written next to a dashed line is the proposal of the process in that round, and an arrow that points upwards is a delivery. The faulty $p_1$ decides its own proposal, delivers $m_1$ and then $m_2$ (in red) and crashes (the star). The message $m_1$, in blue, reaches $p_2$ and $p_3$ when they have already proposed: they decide $\\{m_2\\}$ in round 1 and $\\{m_1\\}$ in round 2, and they deliver the two messages in the opposite order.

The correct processes deliver $m_2$ and then $m_1$, in the same order: the regular specification is satisfied. But $p_1$ delivered $m_1$ before $m_2$: uniform total order is violated. A uniform reliable broadcast does not help. In this execution every message that the broadcast delivers to $p_1$ is delivered to the correct processes as well, so the broadcast already behaves as a uniform one, and the violation is there all the same: the slowness of $m_1$ is enough.

**Uniform consensus.** In a uniform consensus no two processes decide differently, whether they are correct or faulty. A process delivers only the messages of the decided sets, round after round, and the decided set of each round is now the same for every process that decides in that round: either a process decides, and then it decides like the others, or it crashes before deciding, and then it delivers nothing in that round. So a process that crashes has delivered, up to that moment, what the correct processes deliver, in the same order, and it has stopped at some point: its sequence is a prefix of theirs. This gives uniform agreement and uniform total order, with a reliable broadcast that is only regular; a stronger broadcast cannot make things worse, so the result is uniform with a uniform broadcast too. To obtain a uniform total order broadcast it is enough to run the same algorithm on a uniform consensus.

### Is a non-uniform consensus possible in every system model?

No. Non-uniform algorithms belong to the models in which a perfect failure detector is available, where a process that has crashed can be told with certainty from a slow one. In an eventually synchronous system, the model of Paxos, every consensus algorithm is uniform: a non-uniform variant cannot exist. The lecture gives only the intuition of the proof.

Suppose that an algorithm had an execution in which a process $p$ decides a value and crashes, and the other processes decide a different value. Until the system becomes synchronous, a crashed process and a slow one cannot be distinguished, so there is a second execution in which $p$ does not crash: its messages are only delayed for long enough, as if a partition separated $p$ from the others. The other processes observe exactly what they observed in the first execution, and they decide as they did there; process $p$ also decides as before. But now $p$ is correct, and two correct processes have decided differently: the algorithm violates plain agreement too, so it is not a consensus algorithm.

So in an eventually synchronous system the consensus under the total order broadcast is necessarily uniform, and the total order broadcast built on it is uniform.

## Total order broadcast and consensus are equivalent

### How can consensus be implemented with a total order broadcast?

Suppose that somebody gives us a module of total order broadcast that is guaranteed to be correct, and nothing else: the system is asynchronous, the processes may crash, and nothing more is known about it. Consensus can be implemented in a few lines. Each process broadcasts its proposal with the total order broadcast, and it decides the first value that the total order broadcast delivers.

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

- **Termination:** a correct process that proposes broadcasts its value; by validity it delivers it, and by agreement all the correct processes deliver it. So every correct process delivers at least one message, and it decides.
- **Validity:** by no creation, a delivered value was broadcast, that is, proposed, by some process.
- **Integrity:** the variable \`first\` lets a process decide only once. Without it, a process would decide again at every delivery.
- **Agreement:** all the correct processes deliver the messages in the same order, so the first message is the same for all of them. It cannot happen that somebody decides $1$ and somebody else decides $5$.

If the total order broadcast is uniform, and a faulty process delivers a prefix of the common sequence as in the algorithm of this lecture, the first message is the same for the faulty processes too, and the consensus is uniform.

Everything that is needed to solve consensus is inside the module: no assumption on synchrony, on failure detectors or on the number of crashes has been added. This is what encapsulation means.

The exercise also shows how an algorithm should be described. The sentence "each process broadcasts its proposal in total order and decides the first message that it delivers" is a complete answer: it is not ambiguous, and the pseudocode can be rebuilt from it.

### Can total order broadcast be implemented in an asynchronous system?

The two abstractions are equivalent: with consensus and a reliable broadcast we build total order broadcast, as this lecture has shown, and with total order broadcast we build consensus. Whoever can solve one problem can solve the other, and whoever cannot solve one cannot solve the other.

So consider an asynchronous system with ten processes, one of which may crash. Total order broadcast cannot be implemented there. If an algorithm for it existed, the construction above would turn it into an algorithm for consensus in an asynchronous system with one crash, and the FLP theorem (Fischer, Lynch and Paterson, lecture 15) says that no such algorithm exists.

## Exercises

### How can the algorithm be modified to deliver in a total order that is also causal?

The slides leave it as an exercise, marked as difficult; the lecture adds a hint with three ingredients.

- **Vector clocks.** Causality has to be represented somewhere: each message carries a vector clock, as in the Waiting Causal Broadcast (lecture 9).
- **The sorting function and the rounds** keep ordering the messages that are concurrent: two concurrent messages decided in the same round are ordered by \`sort\`, and two concurrent messages decided in different rounds are ordered by the rounds.
- **A queue before the delivery.** The messages of a decided set are not delivered directly in the handler of the decision. They are put in a queue, and a message leaves the queue only when its vector clock says that the messages that causally precede it have been delivered, as the Waiting Causal Broadcast does with its pending messages.

The order stays total because every process puts the same sets in the queue in the same order, and takes the messages out with the same deterministic rule.

### How can mutual exclusion be implemented with a total order broadcast, if no process crashes?

The exercise asks to show that any implementation of total order broadcast is enough to build a mutual exclusion algorithm that does not tolerate failures ($f = 0$). The abstraction is the one of lecture 5: a process requests the critical section, is granted it, and releases it.

The idea is that the total order broadcast gives all the processes the same queue of requests.

1. A process that wants to enter the critical section broadcasts a request with the total order broadcast.
2. Every process keeps a list, and it appends each request to the list when the request is delivered. Even if three processes send their requests at the same time, the three requests are delivered in the same order everywhere, so the list is the same at all the processes.
3. A process enters the critical section when its own request is at the head of its list.
4. A process that leaves the critical section broadcasts a release. The release does not need to be ordered: any broadcast will do, also a best-effort one.
5. A process that receives a release does not discard the head of its list blindly. It stores the release in a set, and it removes the head of the list when the release of that request is in the set; then it removes the release as well. In this way a release that arrives early, when the process still has an older request at the head, is not lost.

Mutual exclusion holds because the list is the same for everybody. If a process is in the critical section, its request is at the head of its own list; at any other process the head is that same request or an older one, never a later one, since a request leaves the head only after its release. So no other process sees its own request at the head. The processes can be out of step: a slow process may still have at the head a request that the others have already removed, and a second release may reach it before the first. Nothing breaks: the releases wait in the set, each one cancels its request when the request is at the head, and the process catches up.

A request must be distinguishable from the previous requests of the same process. Otherwise a process that leaves the critical section and asks for it again could mistake its old request, still at the head of its list, for the new one. It is enough to number the requests of each process, and to write the number in the request and in its release.

### How does the algorithm tolerate crashes, with a perfect failure detector?

The problem is a process that crashes while its request is in the list: when the request reaches the head, nobody will ever release it, and all the others wait forever. With a perfect failure detector $\\mathcal{P}$ the fix is short. Every process keeps the set of the processes that it has detected as crashed, and it removes the head of the list also when the request at the head belongs to a crashed process. It is not necessary to clean the whole list: the requests of the crashed processes are removed one at a time, when they reach the head. So two things can happen to the head: either its owner releases the critical section, or its owner crashes.

The total order broadcast must now be uniform. With a regular one, a process that is going to crash could deliver the requests in an order different from that of the correct processes, see its own request at the head and enter the critical section while a correct process is inside.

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

The variable \`state\` says whether the process is outside the critical section, waiting for it or inside it, and \`sn\` numbers its requests. The last handler is the only one that removes a request: it fires when the request at the head has been released, or when \`owner\`, the process that issued it, has crashed. Without the handler of the crashes and with a regular total order broadcast, the same code is the algorithm of the previous exercise.

The strong accuracy of $\\mathcal{P}$ guarantees that the head is removed only if its owner has released the critical section or has really crashed, so mutual exclusion is preserved. The strong completeness guarantees that the request of a crashed process does not block the list forever, so every request of a correct process reaches the head.
`;export{e as default};