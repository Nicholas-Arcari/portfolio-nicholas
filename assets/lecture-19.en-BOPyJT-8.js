var e=`## Active replication

### How does active replication work?

The previous lecture described passive replication, or primary-backup: a single process, the primary, talks with the clients and handles the replication, while the backups only wait for its updates. **Active replication** is the opposite technique:

- there is no coordinator: all the replicas have the same role;
- each replica is **deterministic**: if two replicas start from the same state and receive the same input, they produce the same output, so the state that a replica reaches depends only on the starting state and on the commands it applies.

It follows that if every replica executes the same list of commands, the clients receive the same response from all the replicas that have not failed. An operation that is not deterministic, such as one that returns a random number, cannot be used as it is: two replicas would draw two different numbers, and their states would diverge.

The list of commands is the same everywhere thanks to a **total order broadcast** (lecture 17). Every replica has a total order broadcast module, and so does every client: the client hands its operation to its module, which broadcasts it; every replica delivers the operations in the same order, applies them, and reaches the same state.

![On the left a grey box labelled Client on top of an orange box labelled Object Software; an arrow labelled Op goes down from it to an orange box labelled TOB. On the right three replicas, each made of a grey circle with the name of a process, P1, P2 or Pn, an orange box under it labelled Replica 1, Replica 2 or Replica 3, and below that an orange box labelled TOB, from which an arrow labelled Op goes up to the replica.](l19-active)
Active replication in the slides. The client hands the operation Op to its total order broadcast module (TOB), and every replica receives Op from its own module. The slide calls the processes P1, P2 and Pn, and the replicas Replica 1, 2 and 3: the third replica is the one on the last process, $p_n$.

### Why does total order broadcast make the object linearizable?

Linearizability needs the three conditions of the previous lecture, which the slides repeat for active replication:

- **Atomicity**: if a replica executes an invocation, all the correct replicas execute the same invocation.
- **Ordering**: all the correct replicas execute any two invocations in the same order.
- **Blocking operations**: when the client sees the reply, its operation has been committed.

A total order broadcast gives the first two. By its agreement property, if a replica delivers a command, every correct replica delivers it; by the total order property, if a replica sees the command in a given position of its sequence, everybody sees it in that position. The slides stress that the total order broadcast must include the clients: a client runs the same algorithm as the replicas, and it is one of the processes of the broadcast.

### When does the client consider its operation completed?

For the third condition the replicas answer the client. Take three replicas and a client that broadcasts the command "append 1" to a list. As soon as a replica delivers the command, it appends 1 to its local copy of the list and replies at once to the client. The client takes the **first reply** it receives, and it does not wait for the others.

The first reply can be trusted if the total order broadcast is uniform. Suppose that replica 1 is the fastest: its list is $[3, 2]$, it delivers "append 1", reaches $[3, 2, 1]$ and replies. At that moment replica 2 may still have $[3]$, but it will deliver "append 2" and then "append 1", in the same order, reach $[3, 2, 1]$ and send the same reply. With a uniform total order broadcast such as the algorithm of lecture 17 built on uniform consensus, this holds even if replica 1 crashes right after replying: what a process delivers before crashing is a prefix of the sequence delivered by the correct processes. With a non-uniform broadcast a replica could deliver in an order that no correct process follows, and then crash, as in the execution of lecture 17 in which $p_1$ delivers $m_1$ before $m_2$ while the others deliver $m_2$ before $m_1$: the client would trust a state that the object never reaches.

### What happens when a replica crashes?

Nothing: active replication needs no recovery action when a replica fails. With three replicas, if replica 3 crashes the other two go on. The crash is handled inside the total order broadcast, which works even if some processes fail, and the client is not affected either, because it takes the first reply.

In primary-backup, instead, the crash of the primary makes the client wait: a new primary has to be elected, it has to bring the backups on par, and only then can it answer.

### What are the strengths and the weaknesses of active replication?

Strengths:

- **Crashes are handled directly in the total order broadcast protocol.**
- **It can be adapted to tolerate Byzantine replicas**, which do not simply crash but behave arbitrarily. The slide says up to $n/3 - 1$ of them; the usual condition is that they are fewer than a third of the replicas, $f < n/3$, that is, $n \\geq 3f + 1$ (lecture 1), which for $n$ a multiple of 3 gives exactly $f \\leq n/3 - 1$. The lecture does not show how.
- **Clients do not have to wait if a crash happens.**

Weaknesses:

- **Non-deterministic operations are hard to implement.** An operation that gets a random number is possible only with techniques that produce the same randomness on every replica, and they are complex.
- **Total order broadcast is expensive, especially with many clients.** With 100 replicas and 1000 clients the broadcast runs on a system of 1100 processes, because the clients take part in it. An algorithm whose messages grow as $n^2$ would send more than a million of them, since $1100^2$ is 1,210,000. For this reason active replication is used only with few clients and few replicas, say three or four clients and three replicas.
- **The set of clients has to be fixed**, which a public service cannot guarantee. The next question explains why.
- **Reads cannot be local.** In primary-backup a read is served directly by the primary; in active replication it has to go through the total order broadcast, as explained below.

### Why is a set of clients that changes over time a problem?

Suppose the list is a public service: the replicas are three, but anybody in the world can turn on a computer and start using the list. The set of clients is not fixed: today there are 10 clients, in two days 100, then 1000, then five more, and nobody can predict how many will come.

The total order broadcast algorithms of the course work on a fixed system: the size $n$ is known, and so are the identities of the processes, as in the test $\\mathit{Crashed} \\cup \\mathit{Acks} = \\Pi$ of the previous lecture. In active replication the system is made of the clients plus the replicas, and this causes two problems:

- the number of messages of the broadcast depends on the clients too, not only on the replicas;
- $n$ becomes a function of time, and the set $\\Pi$ is not known, so the algorithms cannot be used as they are. The replicas, instead, can only decrease, when one of them fails: no system of the course lets new processes join.

Primary-backup does not have this problem. Its system is made only of the primary and the backups, which are fixed; a new client only needs point-to-point communication with the primary, for instance over TCP/IP, and it takes no part in the replication.

Systems whose size changes are called **dynamic systems**, and the arrival and departure of processes is called **churn**. Churn is typical of peer-to-peer systems, in which processes wake up, take part in the network for a while and leave. The algorithms of the course have to be adapted heavily to work with churn, and they also need a bound on it, such as at most three clients joining every hour: even registers, which are simple objects, become much more difficult. At Sapienza, Silvia Bonomi has done much work on registers under churn.

### Why can reads not be served locally?

In primary-backup the primary answers a read at once: it always has the latest state of the object, and it does not need to contact anybody. In active replication a client cannot read the copy of a single replica.

Take three replicas that at time $t$ hold three different lists, and are all correct: replica 1 has $[2, 3]$, replica 2 has $[2]$ and replica 3 has the empty list. They differ because the total order broadcast has not yet delivered everything everywhere: later, replica 2 will deliver the append of 3, and replica 3 the append of 2 and then that of 3. A client that at time $t$ wants the element in position 1 gets 3 from replica 1, while replica 2 and replica 3 have no element in that position: the answer depends on the replica that is asked.

So the read has to be broadcast like any other command. If the total order broadcast delivers "append 2", "append 3" and then "read 1", every replica executes the read after the two appends, and every replica returns 3. In active replication each read costs a total order broadcast, with its messages and its delay, while in primary-backup it costs nothing.

## Replicated objects and consensus

### Is consensus needed to replicate an object?

The slides sum up the two lectures on replication in three points.

- **A replicated generic object, which is deterministic, needs consensus** to be implemented with linearizable semantics. Active replication needs it to build the total order broadcast; primary-backup solves it behind the scenes, since the previous lecture showed that a list solves consensus.
- **Consensus is sufficient to implement any generic replicated object.** An append-only list is already enough, because it gives a total order of the operations. Blockchains are, in most cases, append-only lists: what they keep is a log of transactions, to which transactions can only be appended, and such a log is enough to build any distributed object.
- **Consensus is not necessary for all the objects.** Some special objects can be implemented with linearizable semantics where consensus is impossible: the atomic register (Read-Impose Write-Majority, lecture 13, works in an asynchronous system with a majority of correct processes), the atomic set, and some special kinds of counters.

Replication is not in the main book of the course: the slides are enough. A more compact treatment is in the paper of Rachid Guerraoui and André Schiper, "Fault-Tolerance by Replication in Distributed Systems" (Ada-Europe 1996).

## Raft: goal, model and overview

### What is Raft, and why was it designed?

**Raft** is an algorithm for replicated state machines that follows the primary-backup approach, but in an eventually synchronous system: a system whose delays can go above the synchrony bound and back below it, until a time after which they stay below forever (lecture 3). It works under the same assumptions as Paxos (lecture 15): eventual synchrony and a majority of correct processes. Both are needed. Without eventual synchrony consensus is impossible (FLP), and in an eventually synchronous system no consensus algorithm works if a majority of the processes is not correct; the lecture does not show the proof.

Raft was designed by Diego Ongaro and John Ousterhout, at Stanford University, and published in 2014. Algorithms for replicated state machines were already known, but they were complex, and the goal of Raft was to be **easy to understand**. For this reason the lecture uses the original slides of the authors, which were also made to be easy to understand, with a few sentences added. The website of the course also links a video lecture in which John Ousterhout explains Raft.

### What is a replicated log?

The goal of Raft is a **replicated log**. A log is an append-only list of commands. Each server has a copy of the object, a log and a consensus module, which is Raft: the consensus module keeps the logs consistent, which means that position 2 of the log of server 1 holds the same command as position 2 of the log of server 2, and so on. In the example of the slides the commands are assembly instructions, such as \`add\`, \`jmp\`, \`mov\` and \`shl\`: the object is a distributed processor.

The commands of the log are executed, in order, by a **state machine**: something that has a state, to which a command is applied to reach a new state. A counter in state 1, to which the command "add 1" is applied, goes to state 2. State machines model everything, a computer included, so with a replicated log any computation can be done in a distributed way. A replicated log gives a **replicated state machine**: all the servers execute the same commands in the same order.

### Under which assumptions does Raft work?

- **The system makes progress as long as a majority of the servers is up**, and, which the slides do not say, as long as the system is in a period of synchrony. If the system becomes asynchronous Raft stops working, as the incident at the end of the lecture shows.
- **The failures are crashes**, and there are no Byzantine failures. The slide calls this model fail-stop, in the sense of processes that stop; it is not the fail-stop model of the course, which includes a perfect failure detector that Raft does not have.
- **Messages can be delayed or lost**, but not all of them: a link that loses every message cannot be used to communicate. Raft retries its messages, and a message sent again and again eventually arrives, as with the fair-lossy links of lecture 2.

### Which parts make up Raft?

The lecture follows the five parts of the slides:

1. **Leader election**: one of the servers is selected to act as leader; when the leader crashes, the crash has to be detected and a new leader chosen.
2. **Normal operation**: how the log is replicated while the leader does not die. The followers may fail, and Raft works much like primary-backup, with a few differences.
3. **Safety and consistency after leader changes**: how the logs stay consistent when the leader changes. This is the key problem.
4. **Neutralizing old leaders**: in an eventually synchronous system a leader may not crash, but its channels may become slow. After some time the others believe it dead and go on without it; when the old leader is connected again, it has to be stopped.
5. **Client interactions**: how the clients send their commands, so that the semantics is linearizable.

## Leader election

### Which states can a server be in?

At any given time each server is in one of three states:

- **Leader**: it handles all the interactions with the clients and the replication of the log. There is at most one viable leader at a time. The leader is the primary of primary-backup.
- **Follower**: it is completely passive: it sends no requests, and it only answers the requests it receives. The followers are the backups: the leader sends them, for instance, the command \`add\` to append to their logs, and they append it.
- **Candidate**: a follower that has not heard from the leader for some time, and tries to become the new leader. The candidates are the servers that take part in an election.

In normal operation there is one leader and $N - 1$ followers.

Every server starts as a follower. A follower that does not hear from a leader before a timeout starts an election and becomes a candidate. A candidate whose election ends without a winner, again by a timeout, starts a new election. A candidate that receives the votes of a majority of the servers becomes the leader, while a candidate that discovers the current leader, or a higher term, goes back to being a follower. A leader that discovers a server with a higher term, because it has been isolated and the others have gone on without it, steps down and becomes a follower.

![Three rounded boxes in a row: Follower, Candidate and Leader. An arrow labelled start enters Follower. A black arrow from Follower to Candidate says timeout, start election; a black loop on Candidate says timeout, new election; a black arrow from Candidate to Leader says receive votes from majority of servers. A red arrow from Candidate back to Follower says discover current server or higher term, and a long red arrow from Leader back to Follower says discover server with higher term; next to its head is written step down, in quotes.](l19-states)
The states of a server and the transitions between them, redrawn from the slides with the same labels; by current server the slide means the current leader. The black arrows lead toward the role of leader, the red ones back to follower; the lowest one, marked step down, is a leader that steps down.

### What is a term?

Time is divided into **terms**, numbered with consecutive integers: term 1, term 2, term 3 and so on. A term is similar to an epoch, or to a logical round. Each term begins with an **election**, in which one or more candidates try to become leader. If a leader is elected, the rest of the term is **normal operation** under that leader, which serves the operations of the clients.

- In each term there is at most one leader: two different leaders cannot be elected in the same term.
- Some terms have no leader, because the election fails (a split vote, explained below); then a new term begins, with a new election.
- A new term begins when someone believes that the leader is dead. In an eventually synchronous system the belief can be wrong: the leader may be alive, with slow messages.
- Each server keeps the number of the current term, the last one it knows.

The key role of terms is to identify obsolete information, such as the messages of a leader that has been replaced.

![A horizontal bar divided into five segments labelled Term 1 to Term 5, above an arrow labelled time. Each segment begins with a blue part, the election, followed by a green part, normal operation, except Term 3, which is entirely blue; a red arrow labelled split vote: no leader points to it. A legend explains the two colours.](l19-terms)
Terms on the time axis, redrawn from the slides: every term begins with an election (blue), followed by normal operation under a single leader (green). Term 3 ends without a leader, because of a split vote, and the next term begins at once with a new election. The terms have different lengths, because a term lasts as long as its leader is trusted.

### How does a follower detect that the leader has crashed?

With **heartbeats** and **timeouts**. The leader periodically sends every server a message that means "I am alive". In Raft the heartbeat is an \`AppendEntries\` request with no entries: the leader asks to append nothing to the log, which changes nothing. When the leader has a command to replicate, the request that carries it takes the place of the heartbeat.

The messages of Raft are **remote procedure calls** (RPCs). The name is a fancy one for a simple exchange: a request message, to which the receiver answers with a response message, while the sender waits until the response arrives or the destination is dead.

A follower expects to receive requests from a leader or from a candidate, and every time it receives one it restarts a timeout, the election timeout. If the timeout elapses with no request, the follower assumes that the leader has crashed and starts a new election. Typical values are between 100 and 500 milliseconds, depending on the network.

### Which messages do the servers exchange?

The summary of the slides lists the two RPCs of Raft:

| RPC | Sent by | Arguments | Results |
|---|---|---|---|
| \`RequestVote\` | a candidate, to collect votes | \`term\`, the term of the candidate; \`candidateId\`, the candidate that asks for the vote; \`lastLogIndex\` and \`lastLogTerm\`, index and term of the last entry of its log | \`term\`, the current term of the receiver, with which the candidate updates its own; \`voteGranted\`, true if the vote is granted |
| \`AppendEntries\` | the leader, to replicate the log and find inconsistencies, and as a heartbeat | \`term\`, the term of the leader; \`leaderId\`, so that the followers can redirect the clients; \`prevLogIndex\` and \`prevLogTerm\`, index and term of the entry that precedes the new ones; \`entries[]\`, the entries to store, none for a heartbeat; \`commitIndex\`, the last entry known to be committed | \`term\`, the current term of the receiver, with which the leader updates its own; \`success\`, true if the follower has an entry matching \`prevLogIndex\` and \`prevLogTerm\` |

The summary also lists the rules of each role, which the next sections explain, and the state that each server writes to stable storage before answering an RPC: the current term \`currentTerm\`, the candidate \`votedFor\` that received its vote in the current term, and the log. This state matters in the implementations, in which a server restarts after a crash; in the crash-stop model of the lecture a server that crashes does not come back.

### How does an election proceed?

A follower whose timeout elapses:

1. increments its current term;
2. becomes a candidate;
3. votes for itself;
4. sends a \`RequestVote\` to all the other servers, and retries until one of three things happens:
  - it receives the votes of a majority of the servers: it becomes the leader, and sends \`AppendEntries\` heartbeats to all the other servers;
  - it receives an RPC from a valid leader: it goes back to being a follower;
  - nobody wins the election, and the election timeout elapses: it increments the term and starts a new election.

In the example of the lecture there are six servers, and in term 1 the leader is $p_1$. At some point $p_2$ stops receiving the heartbeats of $p_1$: it moves to term 2, becomes a candidate, puts its own identifier in its set of votes, and broadcasts a \`RequestVote\` for term 2. $p_3$, $p_4$ and $p_5$, still in term 1, receive the request, see term 2, move to term 2 and give their vote to $p_2$. A server gives its vote to the first candidate that asks for it in a term, and only once per term: if $p_6$ too asks them for a vote for term 2, they refuse, because they have already voted in term 2, and to get their vote $p_6$ has to go to term 3. With the votes of $p_2$, $p_3$, $p_4$ and $p_5$, four out of six, $p_2$ has a majority and becomes the leader of term 2. The vote also depends on the logs, as the section on leader changes explains.

### Why can a term not have two leaders?

Because each server gives at most one vote per term, and a candidate needs the votes of a majority. Two majorities of the same set of servers always have a server in common, and that server would have voted twice in the same term. In the example, once $p_2$ has four votes out of six, the servers left are only two, and two votes out of six are not a majority: $p_6$ cannot be elected in term 2. This is the **safety** of the election: at most one winner per term.

### What is a split vote, and how is it made unlikely?

An election can also end with no winner. In the example of the lecture there are five servers, and the leader $p_1$ has crashed. $p_2$ and $p_5$ miss the heartbeats at about the same time: both move to term 2, vote for themselves, and ask the others for their vote. The request of $p_2$ reaches $p_3$ quickly, and that of $p_5$ reaches $p_4$ quickly, while the other two requests are slow. $p_3$ votes for $p_2$, the first that asked, and $p_4$ votes for $p_5$; when the slow requests arrive, $p_3$ and $p_4$ refuse, because they have already voted in term 2. $p_2$ and $p_5$ have two votes each, and the majority of five is three: nobody wins. This is a **split vote**, and term 2 has only the election phase.

![Five horizontal lines for the processes p1 to p5. The line of p1 stops early with a star. Further right, p2 and p5 have a blue dot labelled term 2. Two solid blue arrows go quickly from p2 to p3 and from p5 to p4; two dashed blue arrows go slowly from p2 to p4 and from p5 to p3. Red arrows labelled vote go from p3 to p2 and from p4 to p5. Later, grey arrows labelled no go from p3 to p5 and from p4 to p2. At the end the text 2 votes: p2, p3 is on the line of p2, and the text 2 votes: p4, p5 on the line of p5.](l19-split-vote)
The split vote of the lecture as a space-time diagram. The leader $p_1$ crashes (the star); $p_2$ and $p_5$ time out together, move to term 2 and send their vote requests, in blue: solid the fast ones, dashed the slow ones. $p_3$ and $p_4$ vote for the first request they receive (red) and refuse the second (grey). Each candidate has two votes, its own and one more, and the majority of five is three. The requests to $p_1$, which has crashed, and those between the two candidates, which refuse each other because each has voted for itself, are not drawn.

When a candidate starts an election it also starts a timeout. If the timeout elapses and no leader has been elected, the term has gone wrong, and the candidate starts the election for the next term. If $p_2$ and $p_5$ do it at the same time again, the vote can split again, and so on forever. The election is safe, because it never elects two leaders in a term, but it is not live.

The **liveness** that the slides require is that some candidate eventually wins, and Raft makes split votes unlikely with **random timeouts**: every server chooses its election timeout at random in an interval $[T, 2T]$. It is the same idea as the exponential backoff of computer networks, which avoids collisions in medium access control. Two servers are likely to choose two different timeouts: the one with the shorter timeout starts its election first and, if $T$ is much greater than the time of a broadcast, it collects the votes before the other wakes up. Usually one server times out and wins the election before the others wake up.

The slides add that the system is assumed to be eventually synchronous, and ask why. The mechanism works only when the system is synchronous. If $p_3$ starts its election at minute 3 and $p_2$ at minute 5, $p_3$ wins, because in two minutes a fast network disseminates its requests to everybody; but in a period of asynchrony the requests of $p_3$ can take two minutes, $p_2$ starts at minute 5, and the two elections clash again. In an eventually synchronous system there is a time after which the system is synchronous forever, and from then on the random timeouts elect a leader.

### Can split votes be avoided altogether?

No. A mechanism that always avoided split votes, even in a period of asynchrony, would always elect a leader, and the leader would then solve consensus: FLP (lecture 15) forbids it. It is the problem of the dueling proposers of Paxos (lecture 15) from another perspective: there two proposers kill each other's prepare, here two candidates kill each other's election, and later in the lecture the leaders of Raft too depose each other. As long as the system is asynchronous an algorithm is either safe or live, not both. Every algorithm chooses safety, because a state machine that is not safe goes into a wrong state and answers the clients wrongly: in a period of asynchrony the algorithms freeze, and they resume when the system becomes synchronous again.

Two ideas that come to mind do not help:

- **An odd number of servers.** The vote can still split: with five servers and three candidates the votes can be divided as 2, 2 and 1, and nobody reaches three. Moreover, as soon as one server crashes the live servers are an even number.
- **Priorities**, for instance letting the server with the lowest identifier start first. If the server with the priority is dead, the others wait forever; if they stop waiting after a timeout, a server with the priority that is only slow is taken for dead, and the elections clash again. A server must still give its vote to the first candidate that asks, because it cannot know whether a candidate with a lower identifier is alive. Raft does not use priorities, which would make the algorithm more difficult in other cases.

## Log replication

### How is the log structured?

Each log is a sequence of **entries**, numbered by an **index**: index 1 is the first position. An entry contains:

- the **term** in which it was created, that is, the term of the leader that generated it;
- the **command** to execute, which depends on the object: in the most general case, any instruction.

In the example of the slides the logs of the followers are shorter than that of the leader, or as long as it: the leader has sent its entries, and some of them have not arrived yet.

![Five logs one above the other, with the indices 1 to 8 on top. Each box shows a term above a command. The leader has 1 add, 1 cmp, 1 ret, 2 mov, 3 jmp, 3 div, 3 shl and 3 sub. The four followers have the first five of these entries, all eight, the first two, and the first seven. A red bracket under the logs, from index 1 to index 7, is labelled committed entries.](l19-log)
The structure of the log, redrawn from the slides with the same data: each box is an entry, with its term above and its command below, and the colours distinguish the terms. Entries 1 to 7 are committed, because each is stored on at least three servers out of five; entry 8 is only on the leader and on the second follower.

Can position 2 hold entries of the same term but with different commands, for instance \`cmp\` on half of the replicas and \`add\` on the other half? No. The entries of term 1 were all created by the leader of term 1, which is unique, and a leader that sent two different commands for the same position would be crazy. The leader sends the commands to every follower in the same order. The replication does not use a total order broadcast: it is a broadcast from a single sender, in FIFO order, which is easy to obtain by numbering the messages.

### When is an entry committed?

The leader answers the client only when the entry is **committed**: when it knows that the operation has been executed in a certain position, and that everybody will see it in that position.

In primary-backup with a perfect failure detector (lecture 18) the primary waited for the acknowledgments of all the processes that were alive, and to know who was alive it needed $\\mathcal{P}$, which cannot be built in an eventually synchronous system. In Raft the leader waits for a majority: an entry is committed when it is stored on a majority of the servers, the leader included. A committed entry is durable, and the state machines will eventually execute it.

Why a majority? Because a minority can crash entirely. Suppose the leader answered after the acknowledgments of a minority, itself included. The client takes the result and leaves, and it may disconnect. If then all the servers that have seen the command crash, the command disappears forever: a new leader is elected that has never seen it, while the client believes that its command will be seen by everybody in the future.

The slides warn that this definition of committed holds during normal operation: when the leader changes it is not enough, and later it will be refined.

### Where has this pattern been seen before?

A server needs a majority to become the leader of a term, and then a second majority to commit each entry. It is the pattern of Paxos (lecture 15): a majority of promises in the first phase, and then a majority of acceptances in the second. The algorithms that solve consensus in eventually synchronous systems have two phases of this kind, and an algorithm that claims to solve it with a single phase should not be trusted. The structure of the algorithms follows from the impossibility results, whose proofs are not part of the course.

### How does Raft work while the leader is correct?

1. The client sends its command to the leader.
2. The leader appends the command to its log.
3. The leader sends an \`AppendEntries\` to the followers, and waits for a majority of acknowledgments.
4. Once the new entry is committed, the leader passes the command to its state machine and returns the result to the client. It tells the followers which entries are committed in its next \`AppendEntries\` requests, through \`commitIndex\`, and the followers pass the committed commands to their state machines.

If another client sends a request in the meantime, the leader does the same for it: it is the leader that decides the order of the commands. If a follower crashes or is slow, the leader keeps retrying its requests. A crashed follower will never answer, which does no harm; a slow one will eventually receive the commands, in order.

Performance is optimal in the common case: a command needs one successful RPC to any majority of the servers. With $N$ servers, a command costs about $2N$ messages, $N$ to reach everybody and $N$ to come back. Over a term the cost is that of the election, paid once at the beginning, plus $2N$ messages for each of the $C$ requests of the clients. Fewer than $N$ messages cannot reach everybody, so as long as the leader does not die Raft is as good as possible. This holds if the followers are neither crashed nor slow: otherwise the leader keeps retrying, and the number of messages depends on the timeouts, and is no longer bounded.

### Which property links the logs of different servers?

**Log consistency**. If two entries on different servers have the same index and the same term:

- they store the same command, because they were sent by the same leader, which sends a single command for each position;
- the two logs are identical in all the preceding entries.

It follows that if an entry is committed, all the preceding entries are committed too.

In the example of the slides two logs are equal up to index 5 and differ at index 6, where the first has \`div\` of term 3 and the second \`sub\` of term 4. This can happen. The second server did not receive \`div\`, because the message was slow; meanwhile someone started an election for term 4, and someone won it, because an entry of term 4 exists only if a leader of term 4 has been elected, with a majority, and has started to push its entries.

Along a log the terms never decrease, so a log with the terms 1, 4, 3, 2 is impossible. A leader appends only entries of its own term, the highest it knows, and a server that has moved to a term rejects the messages of the older terms: it trusts only the leader of its term, because the older leaders are dead or slow. As in Paxos, moving to a new term kills the older terms, at least locally on that server.

Since equal entries imply equal prefixes, an implementation can discard the beginning of the logs once every server that is alive holds it; the lecture does not go into this optimization.

### How does the leader enforce log consistency?

With the **consistency check** of \`AppendEntries\`. Every request carries the index and the term of the entry that precedes the new ones, \`prevLogIndex\` and \`prevLogTerm\`, and the follower accepts the new entries only if its log has a matching entry at that index; otherwise it rejects the request.

In the example of the slides the leader of term 3 pushes \`jmp\` at index 5, and says: append it only if your entry at index 4 is of term 2. The term is enough, and the command of that entry, \`mov\`, does not need to be sent. The first follower has \`mov\` of term 2 at index 4, and it accepts. The second has \`shl\` of term 1 at index 4, and it refuses: it answers that it cannot append, because its previous entry is different from that of the leader.

![Two pairs of logs separated by a dotted line, with the indices 1 to 5 on top. In both pairs the leader has 1 add, 1 cmp, 1 ret, 2 mov, 3 jmp, and the text says entry 5, preceded by (4, term 2). In the first pair the follower has 1 add, 1 cmp, 1 ret, 2 mov, and the text says succeeds: matching entry. In the second pair the follower has 1 add, 1 cmp, 1 ret, 1 shl, and the text says fails: term 1 at index 4, in red. Dashed red boxes surround index 4 in every log.](l19-check)
The consistency check, redrawn from the slides. The leader sends entry 5 (\`jmp\`, of term 3) together with the index and the term of the entry before it, 4 and 2, and the follower compares them with its own entry 4 (dashed boxes). Above, the follower has \`mov\` of term 2 and accepts; below, it has \`shl\` of term 1 and refuses.

The check is the step of an induction. Every time an entry was appended, its predecessor was checked; so if two logs agree on an entry, they agree on its predecessor, which was checked when that entry was appended, and so on back to the first entry. The lecture does not show the proof.

A follower that keeps refusing is not dead, but its log has to be repaired: it is the leader that erases its wrong entries and replaces them with its own, as the next section explains.

## Leader changes and safety

### In which state can a new leader find the logs?

At the beginning of a new term the old leader may have left some entries partially replicated. The new leader takes no special step: it just starts normal operation. **The log of the leader is the truth**: the leader never removes entries from its own log, it only appends, and it eventually makes the logs of the followers identical to its own, forcing them to remove the entries that differ.

Several crashes in a row can leave many extraneous entries, as in the five logs of the slides. Which entries are committed? Entries 1 and 2, which are on every server, and entry 3, which is on $s_1$, $s_2$ and $s_3$ with term 5, a majority. No other entry is committed.

![Five logs labelled s1 to s5, with the indices 1 to 7 on top; each box shows a term. s1 has 1 1 5 6 6 6, s2 has 1 1 5 6 7 7 7, s3 has 1 1 5 5, s4 has 1 1 2 4, and s5 has 1 1 2 2 3 3 3. A dashed red line surrounds indices 1 and 2 of all the logs and index 3 of s1, s2 and s3. On the right, s1, s2 and s3 are marked can be elected, and s4 and s5 cannot be elected, in red.](l19-leader-changes)
Five logs after several crashes, redrawn from the slides (only the terms are shown). The dashed line encloses the committed entries: indices 1 and 2, on every server, and index 3, on three servers out of five. On the right, which servers can be elected with the voting rule explained below: exactly those whose log contains all the committed entries. The labels on the right are not in the slides.

The committed entries must not be overwritten, so the new leader must have them: only $s_1$, $s_2$ or $s_3$ may be elected. If $s_5$ became the leader, it would try to replace the entry of term 5 at index 3 with its own entry of term 2. An entry that is not committed can be erased, like that entry of term 2 on $s_5$. A committed entry cannot, because when an entry is committed the leader does something that cannot be undone: it replies to the client. From that moment the client knows that its operation has been executed, and cancelling the operation would violate the contract with the client: the object would no longer be linearizable.

### What does safety require in Raft?

The **safety requirement**: once a log entry has been applied to a state machine, no other state machine must apply a different value for that entry. If at index 3 an operation has been committed, say an add, no server may commit a sub at index 3 in the future.

Raft guarantees it with its **safety property**: if a leader has decided that a log entry is committed, that entry will be present in the logs of all future leaders. The property implies the requirement because:

- leaders never overwrite entries in their logs;
- only entries in the leader's log can be committed, because a server that is not the leader cannot push entries on the others, which would not accept them;
- entries must be committed before they are applied to the state machine, and before the reply to the client.

To obtain the property, Raft changes two things with respect to what has been seen so far: it restricts the leader election, so that a server without the committed entries cannot be elected, and it refines the definition of committed.

### How does the vote choose a leader with all the committed entries?

A server cannot tell which entries are committed. In the example of the slides there are three servers: the first and the third have entry 5, the second does not, and the third becomes unavailable during the leader transition. Entry 5 is in fact on a majority, but with the third server unreachable the other two cannot tell whether it is committed. So the election chooses the candidate whose log is the **most likely to contain all the committed entries**.

A candidate includes in its \`RequestVote\` the index and the term of its last entry, \`lastLogIndex\` and \`lastLogTerm\`, and a voting server $V$ denies its vote to a candidate $C$ if its own log is "more complete":

$$(\\mathit{lastTerm}_V > \\mathit{lastTerm}_C) \\lor (\\mathit{lastTerm}_V = \\mathit{lastTerm}_C \\land \\mathit{lastIndex}_V > \\mathit{lastIndex}_C)$$

that is, if the last entry of $V$ has a higher term, or the same term and a higher index. The leader will then have the most complete log among the majority that elects it.

In the example of the lecture $p_1$ has three entries of term 1 and two of term 2, and $p_2$ has three entries of term 1 and one of term 2. When $p_2$ asks $p_1$ for its vote, $p_1$ compares the two logs: the last terms are equal, but $p_1$ has two entries of term 2 and $p_2$ only one. $p_1$ has seen more, and it denies the vote.

### When is an entry of the current term committed?

The first of the two cases of the slides: the leader decides that an entry of its current term is committed. $s_1$ is the leader of term 2, and its \`AppendEntries\` for entry 4 has just succeeded on $s_3$: entry 4, of term 2, is now on $s_1$, $s_2$ and $s_3$, a majority, and it is committed.

![Five logs labelled s1 to s5 with the indices 1 to 6 on top: s1 has 1 1 2 2 2, s2 and s3 have 1 1 2 2, s4 has 1 1 2, and s5 has 1 1. A dashed red box surrounds index 4 of s3. On the right, in blue, leader for term 2 next to s1 and AppendEntries just succeeded next to s3; in red, cannot be elected for term 3 next to s4 and s5.](l19-commit-current)
The first case of the slides, redrawn with the same logs: $s_1$ is the leader of term 2, and its \`AppendEntries\` for entry 4 has just succeeded on $s_3$ (dashed box). Entry 4 is now on three servers out of five, and neither $s_4$ nor $s_5$ can be elected for term 3.

The decision is safe, because the leader of term 3 must contain entry 4. $s_2$ and $s_3$ can be elected, because everybody votes for them. $s_4$ cannot: when it asks $s_1$, $s_2$ or $s_3$ for their vote, they see the same last term, 2, but a longer log than that of $s_4$, and they deny it, so $s_4$ can collect only its own vote and that of $s_5$. Nor can $s_5$, whose last entry has term 1: all the others deny their vote. So every server that can be elected contains entry 4, and the leader of term 2 can answer the client: even if it dies now, whichever server becomes the leader contains the entry, finishes replicating it, and, if the client asks again, finds the operation in its log and answers.

### Why is a majority not enough for an entry of an earlier term?

The second case: the leader is trying to finish committing an entry of an earlier term. $s_1$ is the leader of term 4 and is replicating its entry 3, which is of term 2: the \`AppendEntries\` has just succeeded on $s_3$, so entry 3 is now on $s_1$, $s_2$ and $s_3$, a majority. Yet it is **not safely committed**. $s_5$ can still be elected leader for term 5, for instance if $s_1$ crashes now: its last entry has term 3, higher than the term 2 of the last entries of $s_2$, $s_3$ and $s_4$, which grant their vote. Once elected, $s_5$ would overwrite entry 3 on $s_1$, $s_2$ and $s_3$ with its own entries of term 3.

![Five logs labelled s1 to s5 with the indices 1 to 6 on top: s1 has 1 1 2 4, s2 and s3 have 1 1 2, s4 has 1 1, and s5 has 1 1 3 3 3. A dashed red box surrounds index 3 of s3. On the right, in blue, leader for term 4 next to s1 and AppendEntries just succeeded next to s3; in red, can be elected for term 5 next to s5.](l19-commit-earlier)
The second case of the slides, redrawn with the same logs: $s_1$, the leader of term 4, has just replicated on $s_3$ its entry 3, which is of term 2 (dashed box). The entry is on a majority, but $s_5$, whose last entry has term 3, can still be elected for term 5 and overwrite it.

How can $s_5$ hold three entries of term 3 that nobody else has? The lecture reconstructs a possible history:

1. Entries 1 and 2, of term 1, are on every server. $s_1$ is the leader of term 2: it appends entry 3 to its log, but its messages are slow, and nobody else receives it.
2. $s_5$ stops trusting the leader of term 2 and starts an election for term 3. $s_2$, $s_3$ and $s_4$, whose logs are not more complete than its own, vote for it. $s_1$ denies its vote, because its log is more complete, but it moves to term 3. $s_5$ becomes the leader of term 3.
3. The clients send commands to $s_5$, which appends three entries of term 3 to its log. But $s_5$ is partitioned from the network: its messages, heartbeats included, are slow and reach nobody.
4. $s_1$ never sees the end of the election of term 3, starts an election for term 4, and wins it with the votes of $s_2$, $s_3$ and $s_4$. As the leader of term 4 it appends the entry of term 4 and starts pushing its log, beginning with entry 3, of term 2.

$s_5$ does not even know yet that it is no longer the leader: it will learn it from a message of term 4, and it will step down.

### Which rule decides when an entry is committed?

The new commitment rule of the slides. For a leader to decide that an entry is committed:

- the entry must be stored on a majority of the servers, and
- at least one new entry of the leader's term must also be stored on a majority of the servers.

In the example, once $s_1$ has pushed entry 4, of term 4, on $s_2$ and $s_3$, entry 4 is committed, and $s_5$ can no longer be elected leader for term 5: its last entry has term 3, and $s_1$, $s_2$ and $s_3$, whose last entry has term 4, deny their vote, so $s_5$ can collect at most its own vote and that of $s_4$. Entries 3 and 4 are both safe. Every server that can still be elected contains entry 3: pushing the new entry has also killed any other server that believed in an older term.

![Five logs labelled s1 to s5 with the indices 1 to 6 on top: s1, s2 and s3 have 1 1 2 4, s4 has 1 1, and s5 has 1 1 3 3 3. A dashed red box surrounds index 4 of s1, s2 and s3. On the right, in blue, leader for term 4 next to s1; in red, cannot be elected for term 5 next to s5.](l19-commit-rule)
The new commitment rule at work, redrawn from the slides: $s_1$ has stored entry 4, of its own term 4, on $s_2$ and $s_3$ (dashed box). Now $s_5$ cannot be elected for term 5, and entries 3 and 4 are both committed.

In summary, an entry $X$ pushed by the leader of term 4 is committed under one of two rules:

- if the term of $X$ is 4, the term of the leader, $X$ is committed when it is on a majority, as before;
- if the term of $X$ is lower than 4, because $X$ was generated by an older leader, a majority is not enough: $X$ is committed when the leader stores on a majority a later entry $Y$ of term 4. Then $Y$, $X$ and all the entries before them are committed.

The combination of the election rule and of the commitment rule makes Raft safe. The only change concerns the entries of the old leaders: for the entries generated by the leader itself the rule is the one already seen.

### How does the new leader repair the logs of the followers?

Leader changes can leave the logs in very different states. In the example of the slides the leader of term 8 has ten entries, and a follower can:

- miss entries, like (a), which lacks the last one, and (b), which lacks the last six;
- have extraneous entries, like (c), with an eleventh entry of term 6, and (d), with two entries of term 7;
- both, like (e), which has entries of term 4 at indices 6 and 7, where the leader has entries of term 5, and lacks the last three, and (f), which has entries of terms 2 and 3 from index 4 on.

A follower can have more entries than the leader, because a server can be elected as long as a majority of the servers has a log no more complete than its own.

![The log of the leader for term 8, 1 1 1 4 4 5 5 6 6 6, above six follower logs labelled a to f, with the indices 1 to 12 on top. a has 1 1 1 4 4 5 5 6 6, with a dashed blue box on the empty index 10; b has 1 1 1 4, with a dashed blue box from index 5 to 10; c has 1 1 1 4 4 5 5 6 6 6 6, with a dashed red box on index 11; d has 1 1 1 4 4 5 5 6 6 6 7 7, with a dashed red box on indices 11 and 12; e has 1 1 1 4 4 4 4, with a red box on indices 6 and 7 and a blue box from 8 to 10; f has 1 1 1 2 2 2 3 3 3 3 3, with a red box from index 4 to 11. On the right: missing for a and b, extraneous for c and d, both for e and f.](l19-inconsistencies)
The possible logs of the followers when a leader of term 8 takes over, redrawn from the slides with the same data. The red boxes surround the extraneous entries, which the leader will make the follower delete, and the blue boxes the positions that the follower lacks. The slide marks only the missing positions of (e), but its entries 6 and 7, of term 4, are extraneous too. In (f) the entries of the leader from index 4 on are missing as well, and they will take the place of the red ones.

The new leader must make the logs of the followers consistent with its own: delete the extraneous entries and fill in the missing ones. For each follower the leader keeps \`nextIndex\`, the index of the next log entry to send to that follower, initialized to one plus the last index of the leader. When the consistency check of \`AppendEntries\` fails, the leader decrements \`nextIndex\` and tries again. The leader and the follower go back together until the first position where their logs are the same, and from there the leader pushes its entries.

In the example of the slides the leader of term 7 has ten entries, so \`nextIndex\` starts at 11 for every follower.

- Follower (a) has four entries. The first \`AppendEntries\` carries the entries from index 11 on, which are none, preceded by entry 10 of term 6: the follower has no entry 10, and it refuses. The leader decrements \`nextIndex\` to 10 and sends entry 10, preceded by entry 9: refused again. Going back this way, \`nextIndex\` reaches 5: the predecessor is entry 4, of term 4, which the follower has, and the check succeeds. The leader then pushes entries 5 to 10.
- Follower (b) has eleven entries, of terms 2 and 3 from index 4 on. Every attempt fails until \`nextIndex\` reaches 4, whose predecessor, entry 3 of term 1, matches. The follower overwrites its entry 4 with the entry of term 4 of the leader and, when it overwrites an inconsistent entry, it deletes all the entries that follow it. Then the leader pushes entries 5 to 10.

In this way the leader learns, for each follower, the position up to which their logs agree: index 4 for (a), index 3 for (b).

![Four logs with the indices 1 to 11 on top. The leader for term 7 has 1 1 1 4 4 5 5 6 6 6. Follower a has 1 1 1 4, with a dashed red box on the empty index 5 and the text nextIndex = 5. Follower b has 1 1 1 2 2 2 3 3 3 3 3, with a dashed red box on index 4, a red line through indices 4 to 11 and the text nextIndex = 4. The last row, b afterwards, has 1 1 1 4.](l19-repair)
The repair of the logs, redrawn from the slides with the same data. \`nextIndex\` starts at 11 for both followers and goes down at every failed check; the figure shows the value at which the check succeeds, with a dashed box on the position that the leader fills. The red line marks the entries of (b) that are deleted when its entry 4 is overwritten, and the last row is (b) right after. The leader then sends both followers its entries up to index 10.

## Old leaders and clients

### What happens if an old leader is not dead?

A deposed leader may not be dead. It may have been disconnected from the network for a while, or its channels may have become slow; meanwhile the other servers elect a new leader; then the old leader is connected again, and it tries to commit the entries of its log. For instance, a leader of term 3 is slow, the system goes on to term 8, and the old leader still believes it is the leader of term 3.

Terms are used to detect stale leaders, and stale candidates as well:

- every RPC carries the term of its sender;
- if the term of the sender is older, the receiver rejects the RPC, and the sender reverts to follower and updates its term;
- if the term of the receiver is older, the receiver reverts to follower, updates its term, and then processes the RPC normally.

So a leader of term 3 that sees a message of term 4, or of any higher term, stops being a leader at once and becomes a follower: this is the **step down**. And a server in term 5 that receives a message of term 4, 3 or 2 discards it, because it is late.

This works because an election updates the terms of a majority of the servers. A candidate elected for term 3 has collected the votes of a majority, so a majority of the servers is in term 3, and every operation of term 2 dies at the moment of the election. A deposed leader cannot commit new entries.

### How do clients interact with Raft?

A client sends its commands to the leader. If it does not know the leader, it contacts any server, and a server that is not the leader redirects it to the leader: the followers know the leader from the \`leaderId\` of \`AppendEntries\`.

The leader does not answer a command until the command has been logged, committed and executed by its state machine. At that point the command will be in the log of every future leader, and it cannot be cancelled any more.

If the request times out, for instance because the leader has crashed, the client reissues the command to some other server, is eventually redirected to the new leader, and retries the request with it.

### How is a command prevented from being executed twice?

If the leader crashes after executing a command but before answering, the client sends the command again, and the new leader must not execute it twice. It is the problem of scenario 2 of primary-backup (lecture 18), and the solution is the same: the client embeds a unique identifier in each command, made of its own identifier and of a sequence number.

- The server includes the identifier in the log entry.
- Before accepting a command, the leader checks its log for an entry with that identifier.
- If it finds one, it ignores the new command and returns the response of the old one, which it finds in the log.

The result is **exactly-once** semantics, as long as the client does not crash.

## A real case: Cloudflare, November 2020

### What happened at Cloudflare on 2 November 2020?

The lecture ends with a real case, which Cloudflare described in the write-up "A Byzantine failure in the real world". Cloudflare is a provider of internet services: a content delivery network, protection from denial of service attacks (the page that checks the browser before letting the user into a website), and more. Its network is a software-defined network: a data plane moves the data, and a control plane, with an API and a dashboard that receive commands, controls the data plane and can change the topology.

On 2 November 2020, at 14:43 UTC, a switch began to fail partially. It did not go down, which would simply have removed a link from the network: it kept working, but in an asymmetric way, and it did not forward all the packets it received. The switch recovered by itself six minutes later, but the effects lasted much longer: the API and the dashboard, which are part of the control plane, were degraded for 6 hours and 33 minutes. The success rate of the API fell at times to 75%, and the dashboard was up to 80 times slower than normal.

A link that loses packets does not become a Byzantine link. The connections run over TCP, which retransmits the lost packets: the information still arrives, but slowly, because a packet may have to be sent several times. The link has become **asynchronous**, and the system is an eventually synchronous system that has gone above its synchrony bound.

The degraded switch carried the traffic of the servers of **etcd**, a distributed key-value store: a database in which values are saved under a key and retrieved by key, like a dictionary in Python. The store was replicated on three servers, so as to keep working if one of them goes down, and inside etcd the replication is done by Raft: its code contains an implementation of Raft, with the messages seen in this lecture.

### Why did Raft stop accepting writes?

Of the three servers, node 3 was the leader. The traffic between node 1 and node 3 went through the degraded switch, while node 2 could talk normally with both. Node 1 no longer received the heartbeats of node 3 in time, so it started an election for a new term, and node 3, seeing the higher term, stepped down. Node 1 could not win, because node 2 kept voting for node 3; besides, node 1 missed the entries sent by the leader, so its log was less complete. But node 1 could not hear the new leader in time either, and it started yet another election, and so on.

As long as the link stayed asynchronous, Raft kept electing leaders and deposing them: a leader could serve a few requests, and then a new election killed it. During an election no write can be committed, because a write needs a leader that pushes the entry on a majority before answering; the requests of the clients were queued, waiting. The etcd cluster was in practice read-only until the switch recovered.

Nobody behaved in a Byzantine way: every server followed the protocol, and the only problem was a link that had become asynchronous.

The failure also had a cascade effect on other systems. With etcd read-only, some database clusters could not confirm that their primary was healthy, and they automatically promoted a replica to primary; the consequences of these promotions kept the API and the dashboard degraded for hours, long after the switch had recovered.

### Was it a Byzantine fault, and could another algorithm have saved the system?

The write-up says that the members of the cluster had conflicting views of reality, which is "known in distributed systems theory as a Byzantine fault". With the definitions of the course it is not: a Byzantine process deviates from the protocol, while here every process followed it, and the system was an eventually synchronous system in a period of asynchrony. After the objections of the distributed computing community, the authors added a postscript saying that the failure is better characterized as an omission fault than as a Byzantine one: the switch omitted some packets, and at the level of the TCP connections the messages were delayed.

On Twitter people discussed adding to Raft a mechanism called **pre-vote**, and the write-up looks at Byzantine fault tolerant algorithms as a direction for the future. A Byzantine fault tolerant algorithm would not have helped: the processes were correct, and the obstacle was the asynchrony. In general, no algorithm saves a system that becomes asynchronous: by FLP, as long as the system is asynchronous an algorithm is either safe or live.

- If it keeps liveness, it is not safe: someone commits one thing and someone else another, and different clients see different results. This is worse than a system that stops.
- So all the existing algorithms give up liveness: when the system is not synchronous they stop making progress, and they resume when the system becomes synchronous again. This is what happened at Cloudflare, where etcd went back to work when the switch recovered.

There is a qualification. In this incident only one link was slow, and nodes 2 and 3, which are a majority, could still talk to each other in time. FLP does not forbid an algorithm to make progress in such a situation: it forbids an algorithm that makes progress in every asynchronous execution. Pre-vote was designed for cases of this kind: before increasing its term and starting an election, a server asks the others whether they would vote for it, and goes ahead only if a majority agrees. Node 1, whose log was behind, would not have obtained that majority, and it could not have deposed the leader. What no algorithm can do is to keep making progress whatever the asynchrony.

The lesson of the lecture is that FLP has an impact on the real world: an impossibility result cannot be avoided by an algorithm, and every system has to decide what to give up when the network stops being synchronous.
`;export{e as default};