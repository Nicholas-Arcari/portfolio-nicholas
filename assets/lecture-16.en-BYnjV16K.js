var e=`## The pseudocode of Paxos, line by line

### Why is Paxos presented a second time, starting from the pseudocode?

The previous lecture built Paxos from its properties: each requirement, from P1 to P2c, fixed a problem of the one before, and an algorithm that maintains them is correct by construction. This lecture goes the other way round, as the course has done for every other algorithm: it starts from a pseudocode and proves that the pseudocode is correct. The algorithm is the same; the code is the one of the paper "A Simpler Proof for Paxos and Fast Paxos" (Marzullo, Mei and Meling).

The code has three constants: the set $A$ of the acceptors, their number $n = |A|$, and the number $f = \\lfloor (n-1)/2 \\rfloor$ of acceptors that may crash. Since $f < n/2$, a set of $n - f$ acceptors is a majority:

| Acceptors $n$ | Crashes tolerated $f$ | Majority $n - f$ |
|---|---|---|
| $3$ | $1$ | $2$ |
| $4$ | $1$ | $3$ |
| $5$ | $2$ | $3$ |
| $6$ | $2$ | $4$ |

An even number of acceptors does not help: four acceptors tolerate one crash, like three, and six tolerate two, like five. The bound concerns the acceptors only. The proposers may crash in any number, as long as one of them keeps working and can bring the algorithm to a decision.

### What does a proposer do?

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

A proposer works in two phases, the same of the previous lecture: first it prepares a round, then it sends its proposal for that round.

- **Propose.** When a value is proposed, the proposer takes its next round number with \`pickNextRound\`, which returns a number greater than \`crnd\` among those reserved to this proposer. It stores the value in \`cval\`, empties \`P\` and sends \`PREPARE\` with the new round to all the acceptors.
- **Promise.** An acceptor answers with a \`PROMISE\` that carries three numbers: the round \`rnd\` it is answering to, and the pair \`(vrnd, vval)\`, which is the last round in which that acceptor has voted and the value it voted for. The proposer puts the pair in \`P\`. The condition \`rnd = crnd\` is a filter: a promise that answers an older \`PREPARE\` of the same proposer and arrives late does not match the current round, and it is discarded.
- **Accept.** The second phase starts when \`P\` holds the answers of a majority, $n - f$ of them. The proposer computes \`j\`, the largest round in which one of those acceptors has voted, chooses the value in one of the two ways below, and sends \`ACCEPT\` with its round and that value to all the acceptors.
  - If \`j ≥ 0\`, somebody has voted. The proposer gives up its own value and takes the value voted in round \`j\`: that value might have been chosen, and the proposer has no way to know.
  - If \`j = -1\`, nobody in the majority has ever voted, and \`cval\` remains the value of the proposer.

As an example, take a system of three acceptors and a proposer that sends \`PREPARE\` with round $3$ and receives two answers. The first acceptor has voted for the value $10$ in round $1$, and answers \`PROMISE(3, 1, 10)\`. The second has never voted, and answers \`PROMISE(3, -1, -1)\`, where $-1$ is a fictitious round number that means "no vote", the $\\bot$ of the previous lecture. The two answers are a majority and $j = 1$, so the proposer must send \`ACCEPT(3, 10)\`, whatever value it wanted to propose. A promise that carries a round different from $3$, because it answers the \`PREPARE\` of an earlier attempt of this proposer, does not enter \`P\`.

### What does an acceptor do?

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

An acceptor knows the set \`L\` of the learners and keeps three variables, all equal to $-1$ at the beginning: \`rnd\`, the largest round it has seen, which is its promise, and the pair \`vrnd\` and \`vval\`, the last round in which it has voted and the value it voted for.

- **Prepare.** The acceptor handles a \`PREPARE\` only if its round \`prnd\` is greater than \`rnd\`. In that case it moves to the new round, and this is the promise: from now on whatever is older will be discarded. It answers with a \`PROMISE\` that carries the new round and its last vote. If \`prnd\` is not greater than \`rnd\`, the acceptor does not answer at all. The figures of the previous lecture showed a negative acknowledgment (NACK) in this case; this code has none, and silence has the same meaning.
- **Accept.** The acceptor accepts an \`ACCEPT\` whose round \`i\` is greater than or equal to \`rnd\`. Equal, when it is the proposal of the round that the acceptor has promised. Greater, when that round was prepared with the promises of a majority to which this acceptor did not belong: the acceptor then jumps directly to round \`i\`. To accept means to record the vote in \`vrnd\` and \`vval\`, overwriting the previous one, and to send it to all the learners with \`LEARN\`. An \`ACCEPT\` with a round less than \`rnd\` belongs to a round that the acceptor has promised to refuse, and it is ignored.

### What does a learner do, and why is its set a multiset?

\`\`\` Paxos: learner l
Init:
  V := ∅;

on < LEARN, (i, v) > from acceptor a do
  V := V ⊎ {(i, v)};

on event ∃ i, v : |{(i, v) : (i, v) ∈ V}| ≥ n - f do
  v is chosen;
\`\`\`

A learner collects in \`V\` the pairs \`(i, v)\` that the acceptors send, and it decides when the same pair has arrived from a majority of them: the value \`v\` has been voted by $n - f$ acceptors in the same round \`i\`, which is the definition of chosen.

For this count \`V\` cannot be a set, where an element is either present or absent. It is a **multiset**, in which the same element can appear several times: in $\\{1, 1, 1, 2\\}$ the element $1$ has multiplicity $3$ and the element $2$ has multiplicity $1$. A multiset differs from a list only because its elements have no order. The symbol \`⊎\` is the union of multisets, and the last event fires when some pair has a multiplicity of at least $n - f$.

- **Example:** with four acceptors, $n - f = 3$. The acceptors $a_1$, $a_2$ and $a_3$ send \`LEARN\` with the pair $(1, 3)$, that is, round $1$ and value $3$. After the first message $V = \\{(1, 3)\\}$, after the second $V = \\{(1, 3), (1, 3)\\}$, and after the third $V = \\{(1, 3), (1, 3), (1, 3)\\}$: the pair has multiplicity $3$, the event fires, and the learner decides $3$.

### Why does a proposer need a timeout, if the code has none?

The code has neither negative acknowledgments nor timeouts. If the round of a proposer is too old the acceptors do not answer, the event \`|P| ≥ n - f\` never fires, and nothing else happens. The authors leave a timer implicit: a proposer that starts a round also starts a timeout, and if the timeout expires before a decision it proposes again with its next round number, and so on until a value is decided. An implementation with NACKs does the same thing, only sooner.

Without the timeout the algorithm would not terminate:

- **Lost messages.** If a \`PREPARE\` or a \`PROMISE\` is lost, the proposer waits for a majority that never comes. A perfect link loses nothing between two correct processes, but the messages of a process that crashes may be lost.
- **A rival that crashes.** No message needs to be lost. A proposer $p_1$ prepares round $1$. A second proposer $p_2$ prepares round $2$, so that the acceptors now refuse round $1$, and then it crashes before sending its \`ACCEPT\`. Round $2$ will never be completed, and the \`ACCEPT\` of $p_1$ is ignored. But $p_1$ is correct, and termination requires it to decide: it has to give up round $1$ and start again with a higher round.

### Can an acceptor vote for two different values?

It can. The handler of \`ACCEPT\` overwrites \`vval\`, and what it overwrites may be a different value. Take three acceptors, of which one may crash, and two proposers: $p_1$ uses the odd rounds and wants the value $10$, $p_2$ uses the even rounds and wants the value $5$.

1. $p_1$ sends \`PREPARE\` with round $1$, and the acceptors promise. $p_1$ sends \`ACCEPT(1, 10)\`, but only the copy for $a_1$ arrives: $a_1$ votes for $10$ in round $1$.
2. $p_2$ sends \`PREPARE\` with round $2$, and it receives the promises of $a_2$ and $a_3$: a majority in which nobody has voted. So $p_2$ is free to propose its own value.
3. $p_2$ sends \`ACCEPT(2, 5)\`. For $a_1$ the round $2$ is greater than its \`rnd\`, which is $1$: it accepts, and its vote changes from $10$ in round $1$ to $5$ in round $2$.

![Five process lines: three acceptors, a1, a2 and a3, and two proposers, p1 with v = 10 and p2 with v = 5. From p1, at the label PREPARE(1), three arrows go to the acceptors and three dashed arrows come back. Then from p1, at the label ACCEPT(1, 10), a single arrow goes to a1, where the pair 1, 10 is written. Then from p2, in blue, at the label PREPARE(2), two arrows go to a3 and a2 and two dashed arrows come back. Finally from p2, at the label ACCEPT(2, 5), three arrows go to the acceptors, and the pair 2, 5 is written at the right end of each acceptor line.](l16-overwrite)
The execution as a diagram; the dashed arrows are the promises, and a pair above the line of an acceptor is its vote, round and value. The acceptor $a_1$ votes twice: for 10 in round 1, when it is the only one to receive the proposal of $p_1$, and then for 5 in round 2. The promises that $p_2$ collects come from $a_2$ and $a_3$, which have not voted: this is why $p_2$ may propose its own value.

Overwriting is safe here because $10$ was never chosen: only one acceptor out of three had voted for it. From the moment in which two acceptors have voted for $5$ in round $2$, instead, $5$ is chosen, and no proposer will ever be able to send a different value. This is what the proof shows.

## The proof of safety

### Which properties must be proved?

Say that an acceptor has **voted** for $v$ in round $i$ when it has accepted the proposal with round $i$ and value $v$. The properties to prove are the three safety properties of consensus, in the terms of Paxos:

1. Only a value that has been proposed can be chosen.
2. A single value is chosen.
3. Only a chosen value is learned by the learners.

The first and the third can be read in the code. A value enters the system only with a \`Propose\`: the \`cval\` that a proposer sends is either its own value or a value found in a promise, that is, a value that was already in an earlier \`ACCEPT\`. And a learner decides only when a pair has arrived from $n - f$ acceptors, which means that a majority has voted for that value in that round. The property that needs a proof is the second, the agreement.

One fact is used everywhere: **in a round only one value can be voted.** A round number belongs to a single proposer, and a proposer, which is not Byzantine, sends in a round one \`ACCEPT\` with the same value to everybody. Two messages with the same round and two different values cannot exist.

### Which claim implies that a single value is chosen?

The proof goes through a claim on the votes:

**If an acceptor has voted for the value $v$ in round $i$, then no value $v' \\neq v$ can be chosen in a previous round $j < i$.**

A vote, so to speak, looks backwards: nobody votes for a value in a round if a different value has been chosen, or can still be chosen, in an earlier round. Agreement follows. Let $v$ be chosen in round $i$ and $v'$ in round $k$. If $k = i$ the two values coincide, because a round has one value. If $k > i$, some acceptor has voted for $v'$ in round $k$, and by the claim no value different from $v'$ can be chosen in the previous rounds; but $v$ was chosen in round $i$, so $v = v'$.

Put in another way: after the first round in which a value is chosen, every vote of every later round is for that value, and no majority can form on a different one.

### How is the claim proved?

By induction on the round $i$. It starts from an observation: if an acceptor has voted for $v$ in round $i$, somebody has sent an \`ACCEPT\` for round $i$, and the proposer that sent it had collected the promises of a majority $Q$ of the acceptors for its \`PREPARE\` of round $i$. Those promises were compatible with $v$: either they reported no vote at all, or $v$ was the value of the largest round among the votes they reported.

- **Base ($i = 0$):** there is no round before round $0$, so nothing can have been chosen there.
- **Inductive hypothesis:** the claim holds for all the rounds less than $i$.
- **Inductive step:** let $j < i$ be the largest round among the votes reported in the promises of $Q$. The rounds before $i$ are examined in three groups: those after $j$, round $j$ itself, and those before $j$.

The example of the lecture has four acceptors, $i = 8$ and $Q = \\{A_1, A_2, A_3\\}$: the proposer of round $8$ does not hear from $A_4$. The largest round in the promises is $j = 4$, in which $A_1$ and $A_3$ have voted for $v$, while $A_2$ has never voted.

![A table with four rows, A1, A2, A3 and A4, and four columns, r=4, r=5, r=6 and r=7. Row A1: v, then three dashes. Row A2: four dashes. Row A3: v, then three dashes. Row A4: four question marks.](l16-proof-table)
What the proposer of round 8 knows after the promises of $A_1$, $A_2$ and $A_3$, one column for each round from $j = 4$ to $i - 1 = 7$. A $v$ is a vote for $v$. A dash means that the acceptor has not voted in that round and, having promised round 8, never will. A question mark means that nothing is known, because $A_4$ is not in $Q$.

1. **The rounds from $j + 1$ to $i - 1$ (here 5, 6 and 7).** An acceptor votes in rounds that never decrease, and its promise reports its last vote: so $A_1$, $A_2$ and $A_3$ had not voted in the rounds 5, 6 and 7 when they promised, and after their promise for round $8$ they refuse those rounds. These rounds are dead on the whole of $Q$. Another proposer may well have sent a \`PREPARE\` for round $6$, and even an \`ACCEPT\`; but the only acceptor that can vote for it is $A_4$, and one acceptor out of four is not a majority. In general a majority of votes would have to contain a member of $Q$, since two majorities intersect. No value can be chosen in these rounds.
2. **Round $j$ (here 4).** Could $A_1$ report the value $10$ and $A_3$ the value $7$, both for round $4$? No: a round has a single value. So the value voted in round $4$ is one, it is the value $v$ that the proposer of round $8$ has taken, and it is the only value that can be chosen in round $4$.
3. **The rounds before $j$.** An acceptor has voted for $v$ in round $j$, and $j < i$: the inductive hypothesis applies to this vote, and it says that no value different from $v$ can be chosen in a round before $j$.

If the promises report no vote at all ($j = -1$), the first case covers all the rounds before $i$. This completes the proof. All the work is in looking at how the majority $Q$ of the proposer of round $i$ is made; the induction does the rest.

## Round numbers and termination

### How are the round numbers divided among the proposers?

The proof relies on the fact that a round number is used by one proposer only. No communication is needed to guarantee it: the numbers are divided in advance.

- With two proposers, one takes the even numbers and the other the odd ones.
- With three proposers, $P_1$ takes $\\{1, 4, 7, 10, \\dots\\}$, $P_2$ takes $\\{2, 5, 8, 11, \\dots\\}$ and $P_3$ takes $\\{3, 6, 9, 12, \\dots\\}$: the numbers whose remainder modulo $3$ is $1$, $2$ and $0$.
- With $N$ proposers, the proposer $P_k$ takes the numbers that have the same remainder as $k$ modulo $N$: $$R_k = \\{ r \\in \\mathbb{N} : r \\bmod N = k \\bmod N \\}$$

Two different proposers have different remainders, so their sets are disjoint; and each set is infinite, so a proposer always has a higher round to move to.

### What happens if two proposers use the same round number?

Suppose that a bug makes two proposers start with the same round. The answer of the lecture is that **safety** is lost, with this execution: three acceptors, two learners $l_1$ and $l_2$, and two proposers that both use round $1$, $p_1$ with the value $5$ and $p_2$ with the value $6$.

1. Both proposers send \`PREPARE\` with round $1$, and both receive the promises of the acceptors, none of which has voted. The two requests do not disturb each other, because neither round is older than the other.
2. $p_1$ sends \`ACCEPT(1, 5)\`. The acceptors vote for $5$ and send \`LEARN\` to the learners: the copies for $l_1$ arrive, those for $l_2$ are slow. $l_1$ sees a majority for the pair $(1, 5)$ and decides $5$.
3. $p_2$ sends \`ACCEPT(1, 6)\`. For the acceptors round $1$ is still acceptable, since it is equal to their \`rnd\`: they overwrite their vote with $6$ and send \`LEARN\` again. This time the copies for $l_2$ arrive first: $l_2$ sees a majority for the pair $(1, 6)$ and decides $6$.

Two learners have decided two different values. What broke is the fact on which the whole proof rests: in a round, only one value is voted.

A remark on step 1. The acceptor of the pseudocode answers a \`PREPARE\` only if its round is strictly greater than \`rnd\`: after the promise to $p_1$ its \`rnd\` is $1$, and the \`PREPARE\` of $p_2$, which has the same round, would get no answer. With that test an acceptor promises a given round to one proposer only, and since two majorities have an acceptor in common, two proposers cannot both collect a majority of promises for the same round. The execution above therefore needs acceptors that also answer a \`PREPARE\` whose round is equal to the one they have already promised. With the strict test, two proposers with the same round split the promises between them, and what they risk is that neither reaches a majority.

### Why is termination not among the properties that have been proved?

The three properties are all safety properties. The liveness property of consensus, termination, is missing, and it cannot be proved: as long as the system is asynchronous, nothing guarantees that a value will be chosen (it is what the FLP result says). Safety is never violated, whatever the delays are. Progress, instead, can be prevented forever by the **dueling proposers** of the previous lecture: a proposer prepares a round, a second one prepares a higher round and makes the first one useless, the first one times out and prepares a round that is higher still, and so on.

### How does a leader restore termination?

In an eventually synchronous system the delays may grow and shrink for an arbitrarily long time, but from some time on they stay below a bound. To make progress from then on, the proposers use the eventual leader detector $\\Omega$ of lecture 6:

- Only a proposer that $\\Omega$ indicates as the leader runs the algorithm, with its \`PREPARE\` and its \`ACCEPT\`.
- While the system is asynchronous $\\Omega$ can be wrong. It may indicate two, three or all the proposers as leaders at the same time, and they overtake each other as dueling proposers do.
- Once the system has become synchronous, $\\Omega$ indicates the same single leader to everybody. A proposer that is alone cannot be overtaken, because nobody else prepares a higher round: it completes the two phases, and a value is chosen.

This is also why the bound on the delays matters: it is what allows a single leader to be elected.

## Exercises on Paxos

### Two minorities have voted for two different values: can a later round have a third value accepted?

Suppose that, among $n$ acceptors, a proposer $P_1$ makes $n/2 - 1$ acceptors vote for the value $3$ in round $j$, a proposer $P_2$ makes other $n/2 - 1$ acceptors vote for the value $42$ in round $j + 1$, and the remaining acceptors receive no proposal. No value has been chosen. Can another proposer, in a later round $j + k$, make an acceptor accept the value $7$? In the numbers of the lecture there are ten acceptors: four vote for $3$ in round $1$, four vote for $42$ in round $2$, and the question is about round $5$.

A proposer sends an \`ACCEPT\` with a value of its own only if all the promises of its majority report no vote. One is tempted to build such an execution by playing with time: a round number is not an instant, so the \`PREPARE\` of round $5$ could reach the acceptors early, before they vote, and find them empty. The observation is right in general, and the next exercise is built on it, but here it does not work:

- An acceptor that promises round $5$ **before** voting will then refuse the proposals of the rounds $1$ and $2$: it can no longer be one of the eight acceptors that vote for $3$ or for $42$.
- So every acceptor of the majority of round $5$ that votes in those rounds has voted **before** its promise, and the promise reports the vote.
- The acceptors that never vote are two out of ten, and the majority needs six: at least four of its members report a vote.

The proposer of round $5$ must therefore propose $42$ or $3$: $42$ if at least one of the promises reports the vote of round $2$, and $3$ otherwise. No acceptor can accept $7$ in that round. A value that somebody has accepted cannot be ignored, even if it was never chosen.

### A majority has accepted a proposal: can an acceptor still accept a different value?

A cluster has five acceptors, and at a time $t$ three of them have accepted the proposal with round $6$ and value $x$. Is it possible that at a later time $t' > t$ some acceptor accepts a different value $y$? If it is, show an execution; if it is not, say which rule of the algorithm prevents it.

Almost everybody answers that it is not possible: once a value is chosen, no different value can be proposed in a later round. But the rule speaks of later **rounds**, and the question of a later **time**. It is possible, with a proposal of an **older** round that is still in transit:

1. A proposer $p$ sends \`PREPARE\` with round $5$ and receives the promises of $a_3$, $a_4$ and $a_5$, none of which has voted. It sends \`ACCEPT(5, y)\`, and the message is slow.
2. A proposer $q$ sends \`PREPARE\` with round $6$ and receives the promises of $a_1$, $a_2$ and $a_3$. From now on round $5$ is dead on these three acceptors. $q$ sends \`ACCEPT(6, x)\`, and $a_1$, $a_2$ and $a_3$ accept it: at time $t$ the value $x$ is chosen.
3. At time $t' > t$ the \`ACCEPT(5, y)\` reaches $a_4$, which has promised round $5$ and has seen nothing newer: it accepts, and it writes $y$ in its memory.

![Seven process lines: a proposer q at the top, five acceptors from a1 to a5, and a proposer p at the bottom. From p, at the label PREPARE(5), three arrows go to a5, a4 and a3, and three dashed arrows come back. Then from p, at the label ACCEPT(5, y), a single long arrow leaves towards a4. Meanwhile from q, in blue, at the label PREPARE(6), three arrows go to a1, a2 and a3 and three dashed arrows come back; then from q, at the label ACCEPT(6, x), three arrows go to a1, a2 and a3, each of which gets the pair 6, x. A dashed vertical line marks the time t. To the right of it the long arrow from p reaches a4, at a point marked t', where the pair 5, y is written.](l16-old-round)
The execution as a diagram; the dashed arrows are the promises, and a pair above the line of an acceptor is its vote. The round numbers say one thing and the clock another: round 5 is older than round 6, but its \`ACCEPT\` arrives at $a_4$ at the time $t'$, after the time $t$ at which three acceptors have voted for $x$ in round 6. The acceptor $a_3$ has promised both rounds, first 5 and then 6: it is the acceptor that the two majorities have in common, and it would refuse the old proposal.

Nothing is violated. To accept is not to choose: $y$ has the votes of a minority, $a_4$ and at most $a_5$, and it can never reach a majority, because $a_1$, $a_2$ and $a_3$ refuse round $5$. In an asynchronous system a part of the acceptors can remain in an old round; what matters is that it is a minority.

The trick works only with an older round. A proposer that wanted to have $y$ accepted in round $7$ would first need the promises of a majority for round $7$, and any majority contains one of the three acceptors that accept $x$ in round $6$. If that acceptor has already voted, its promise reports $x$, and the proposer must propose $x$. If it has not voted yet, after the promise it refuses round $6$, and then it is not one of the three that accept $x$. The answer "it is not possible, because the value is chosen" is reasonable but incomplete: it forgets the old proposals.

### What changes if the round numbers are pairs ordered by the identifier of the proposer first?

Instead of dividing the integers by their remainders, let every proposer stamp its rounds with a pair $(\\mathit{id}, c)$, where $\\mathit{id}$ is its identifier and $c$ is a local counter that it increments at every attempt: the proposer $1$ uses $(1, 1), (1, 2), (1, 3), \\dots$, the proposer $2$ uses $(2, 1), (2, 2), (2, 3), \\dots$, and so on. Two pairs are compared on the identifier first, and on the counter only when the identifiers are equal: $$(\\mathit{id}_1, c_1) > (\\mathit{id}_2, c_2) \\iff (\\mathit{id}_1 > \\mathit{id}_2) \\lor (\\mathit{id}_1 = \\mathit{id}_2 \\land c_1 > c_2)$$ For example $(3, 2) > (1, 3)$, because $3 > 1$. How are safety and liveness affected?

- **Safety is preserved.** The pairs of two different proposers are different, since they differ in the first component, and any two pairs can be compared. The proof used nothing else about the round numbers: that they are unique, and totally ordered.
- **Liveness is lost, and for good.** The first round of the proposer with the largest identifier is greater than every round of every other proposer: with ten proposers, $(10, 1) > (1, c)$ for every $c$. Suppose that this proposer sends its \`PREPARE\` to a majority and then crashes. The acceptors have promised the round $(10, 1)$, and every \`PREPARE\` of the other proposers is refused, whatever their counter is: no proposal will ever be accepted again. The crash of a single proposer blocks the whole system forever, even after it has become synchronous.

With the integers divided by remainders, or with pairs compared on the counter first as in the previous lecture, this cannot happen: every proposer can always pick a round greater than any given one.

## A closing exercise on registers

### Can a write take effect after its writer has crashed?

The lecture ends with an exercise on registers of the kind solved in lecture 11, in which a writer performs \`write(8)\`, \`write(1)\` and \`write(5)\` and crashes during the last one. One point of its solution is worth keeping. Suppose that some reads return $1$ and another read returns $5$, and that no read that returns $1$ begins after the end of the read that returns $5$. The execution is linearizable: the reads that return $1$ come first, then the linearization point of \`write(5)\`, then the read that returns $5$. If the reads that return $1$ are invoked after the crash, the linearization point of \`write(5)\` falls after the crash of its writer.

There is nothing strange in this. A write that is interrupted by a crash never returns, so it is concurrent with every operation that follows, and it may take effect at any later time, or never. In Read-Impose Write-All and in Read-Impose Write-Majority (lectures 12 and 13) this is literally what happens. A read has two phases: in the first it may find the value $5$, with the highest timestamp, on a process that the writer reached before crashing; in the second, the impose phase, it writes that value to the other processes, and only then it returns it. It is the reader that completes the write, which takes effect when the reader imposes its value: after the death of the writer.
`;export{e as default};