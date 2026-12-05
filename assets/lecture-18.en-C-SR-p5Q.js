var e=`## Why objects are replicated

### What is a remote object, and what is wrong with keeping it on a single server?

This lecture is about software replication in synchronous systems: everything in it assumes a perfect failure detector. The same problem in an eventually synchronous system is the subject of the next lecture, with Raft.

The starting point is a **remote object**: a data structure that lives on a server and that several clients use through the network. The example of the lecture is a list. The list has to be remote because it is shared: an operation done by one client must be seen by the others. Client 1 asks the server to append the number 3, and the list becomes $[3]$; then client 2 asks for the element in position 0, and it receives 3.

This solution is centralized: the entire object is on one server. If the server crashes, the object is destroyed forever.

### How much does replication increase the availability of the object?

A server crashes with a certain probability $p$. This probability is fixed. It depends on the technology of the server, because unreliable hardware fails often, and on events that nobody controls, such as an earthquake that destroys the machine. The engineer who builds the system cannot lower it. What the engineer can do is to keep a copy of the object on several servers: this is **replication**.

In a synchronous system an object replicated on $k$ servers can be built so that it tolerates $f = k - 1$ crashes: the object keeps working as long as one server is alive. With three servers, A, B and C, two of them can go down, and the object becomes unavailable only if all three fail.

The **availability** of an object is the probability that it works, that is, one minus the probability that it fails:

- with a single server the availability is $1 - p$;
- with $N$ replicas whose failures are independent, the object fails only if all the replicas fail, which happens with probability $p^N$, so the availability is $1 - p^N$.

Since $p < 1$, every server that is added multiplies the probability of failure by $p$: the probability of failure decreases exponentially with the number of replicas. With $p = 0.1$, for instance, three replicas bring it from $0.1$ to $0.001$.

### Why must the failures be independent, and how is independence obtained?

The formula $1 - p^N$ holds only if the failures of the replicas are independent: three servers fail together with probability $p^3$ only if the failure of one of them says nothing about the failure of the others. Identical replicas are not independent. If all the replicas run Windows and a bug of Windows is triggered, it is triggered on every replica: they all go down together, and having many of them has been useless.

Independence is obtained with **diversity**. A set of replicas is diverse if the replicas run on:

- different hardware, for instance one replica on an x86 processor, one on ARM and one on RISC-V;
- different operating systems, for instance Linux, FreeBSD and OpenBSD;
- different implementations of the object.

## The system model and the replicated object

### Which processes and which assumptions make up the system?

The model is the usual one, with one difference: the processes are of two kinds.

- The processes are connected by perfect point-to-point links.
- Processes may fail by crashing.
- A perfect failure detector $\\mathcal{P}$ is available, so the system is synchronous.
- $C$ processes are **clients**, $c_1, c_2, \\dots, c_C$: they invoke the operations on the object.
- The other $N$ processes, $p_1, p_2, \\dots, p_N$, implement the distributed object. Each of them holds a copy of the object and is called a **replica**.

### What is a distributed object, and how do clients use it?

A distributed object has a **state** and a set of allowed **operations**.

- The state is the memory that represents the object at a given instant. The state of a list, at the beginning, is the empty list.
- Each operation either reads the state or modifies it. On a list, one operation appends an element at the end, and another one gets an element.

An operation is issued by a client, and it has two events, as on a register (lecture 10):

- the **invocation**, written \`OBJ.OP_NAME([Arguments])\` followed by the identifier of the invoking client. For example \`L.Append(1) C1\`: client $c_1$ invokes the append of 1 on the list \`L\`;
- the **response**, written \`OBJ.OK([Return Values])\` followed by the identifier of the client. For example \`L.OK() C1\`: the list confirms the append to $c_1$. An append returns no value; an operation that reads returns what it has read.

Between the invocation and the response the operation is **pending**. A client does not invoke a new operation until its pending one completes. It is the assumption already made for the registers, where a process does not start a read or a write before its previous operation has ended.

The object is implemented on a set of $N$ processes, and this must be totally **transparent** to the clients: a client sees its append and the confirmation, and it does not know that behind them there are $N$ replicas.

![A horizontal arrow for the client c1. An arrow labelled L.Append(1) C1 goes down from it to an orange box labelled List L, and an arrow labelled L.OK() C1 goes back up from the box to the line of c1. Under the box three grey circles labelled P1, P2 and Pn, with dots between P2 and Pn.](l18-object)
The list as the client sees it: the invocation \`L.Append(1) C1\` and the response \`L.OK() C1\`. Under the list there are the processes that implement it, written P1, P2, ..., Pn, which the client does not see. The slide calls their number $n$, the text $N$.

### Why is a single client easy, and what changes with many clients?

With one client the problem is trivial. All the replicas start with the same list. To append 1, the client broadcasts the operation to the replicas; each replica appends 1 and acknowledges; the client waits for the acknowledgments. A replica may crash before acknowledging, but the perfect failure detector tells the client.

A distributed system has many clients, and their operations overlap. In the example of the slides four clients are active at about the same time: $c_1$ appends 1, $c_2$ reads the first element of the list, $c_3$ appends 2 and $c_4$ reads the first element. Which values may the two reads return? May both return 1? Whenever there is concurrency on an object, the behaviour of the object has to be defined. It is what the consistency semantics did for the register, which is the simplest of the objects: a memory location that can be written and read.

![Four horizontal arrows for the clients c1, c2, c3 and c4. On each arrow an orange box marks an operation: Append(1) on c1, a read of L at index 0 on c2, Append(2) on c3 and the same read on c4. The box of c1 starts first, the boxes of c2 and c3 overlap it and each other, and the box of c4 starts after the other three have ended.](l18-concurrent)
The four concurrent operations of the example; each box goes from the invocation to the response. The two reads, written \`L[0]\`, ask for the first element of the list. The read of $c_2$ overlaps both appends, while the read of $c_4$ starts after the other three operations have ended.

## Consistency criteria and linearizability

### Which consistency criteria exist for a generic object?

A **consistency criterion** defines the results that the operations may return: it defines all the acceptable executions. The literature has three main criteria.

- **Linearizability**, the only one treated in detail here.
- **Sequential consistency.** It is what lecture 11 defined for the register, generalized: there must be a global sequence of all the operations that justifies what every client sees. Nothing changes if the object is a list, a stack, or an operating system to which commands are issued.
- **Causal consistency.** The lecture gives neither its formal definition, which is hard, nor an algorithm; only the idea. Client A writes 1 on an object. Client B reads 1 and then writes 2: the write of B is causally related to the write of A, because B wrote 2 after having read 1. Then everybody must see the operation of A before the second operation of B. It is the causal order of the messages (lecture 9), with operations on an object in place of messages.

### When is an execution on a generic object linearizable?

An execution on a generic object $O$ is **linearizable** if for every operation on $O$ one can find a fictional point, the **linearization point**, between the start and the end of the operation, at which the operation happens instantaneously and becomes visible to the entire system. Linearizable and atomic mean the same thing.

It is the definition that lecture 11 gave for the register, word for word. That lecture used the linearization points, and not the definition of the book, for this reason: the definition with the points is general, and it works for any object and for any number of clients, while the definition of the $(1,N)$ atomic register of the book works only for a register with one writer.

Taken in the order of their linearization points, the operations must form a correct sequential execution of the object: of a list, of a stack, of whatever the object is.

### Is an execution with two appends and two reads of the tail linearizable?

The object is a list, initially empty. \`Append(v)\` adds $v$ at the end, and \`L.tail\` reads the last element; on an empty list it returns $\\bot$. The slides show two executions with four clients.

In the first execution:

- $c_1$ invokes \`Append(1)\`;
- while that append is pending, $c_2$ reads the tail and obtains 2;
- $c_3$ invokes \`Append(2)\`, which overlaps the two previous operations;
- $c_4$ reads the tail after \`Append(1)\` has returned, and obtains 1.

The execution is linearizable. The two appends overlap, so the order of their linearization points can be chosen. Put first the point of \`Append(2)\`, then the point of the read of $c_2$, which returns 2, then the point of \`Append(1)\`: the list is now $[2, 1]$, and the read of $c_4$ returns its tail, 1.

![Four horizontal arrows for c1, c2, c3 and c4, and below them a fifth arrow labelled TIME. Boxes mark the operations: Append(1) on c1, L.tail=2 on c2, Append(2) on c3 and L.tail=1 on c4. Four vertical lines cross the arrows: a blue one just after the start of Append(2), an orange one and a red one a little further right, and a purple one inside L.tail=1.](l18-linearizable-1)
The first execution with its linearization points, drawn as vertical lines. From left to right: blue, the point of \`Append(2)\`; orange, the read of $c_2$, which returns 2; red, \`Append(1)\`, near the end of its interval; purple, the read of $c_4$, which returns 1. The slide writes L.tail=2 for a read of the last element that returns 2.

In the second execution the read of $c_2$ returns $\\bot$, and the read of $c_4$, which starts after both appends have returned, returns 1. This execution is linearizable too, with another choice of the points: first the read of $c_2$, when the list is still empty; then \`Append(2)\`; then \`Append(1)\`. The list is $[2, 1]$ and its tail is 1. This order exists only because the two appends overlap: \`Append(1)\` is invoked first, but its point can be placed at the very end of its interval, after the point of \`Append(2)\`.

![The same four arrows c1, c2, c3 and c4. Boxes: Append(1) on c1, L.tail=\\bot on c2, Append(2) on c3 and L.tail=1 on c4. Append(1) ends shortly after Append(2) starts, and L.tail=1 starts after both have ended.](l18-linearizable-2)
The second execution. The slide writes the result $\\bot$ of the read of $c_2$ as L.tail=\\bot, with the LaTeX command not rendered. The two appends overlap only for a short time, and that is enough to put the point of \`Append(1)\` after the one of \`Append(2)\`.

### Which executions on a stack are linearizable?

A stack has two operations: \`Push(x)\` puts $x$ on top of the stack, and \`Pop()\` removes the element on top and returns it. After a push of a first element and a push of a second one, a pop returns the second.

![Two executions, one above the other, each with two horizontal arrows for c1 and c2. Above: Push(A) and then Pop()=A on c1, Push(B) and then Pop()=B on c2; the two pushes overlap, and so do the two pops. Below: Push(A) and then Pop()=B on c1, Push(B) and then Pop()=B on c2; a red ellipse encircles the two pops.](l18-stack)
The two executions on a stack. Above, the linearizable one, with the order $E$ written below. Below, the one in which both pops return B: the slide circles the two pops in red and calls the execution not legal with respect to the specification of a stack.

In the first execution of the slides $c_1$ invokes \`Push(A)\` and later a \`Pop()\` that returns A; $c_2$ invokes \`Push(B)\`, which overlaps the other push, and later a \`Pop()\` that returns B and overlaps the other pop. The execution is linearizable, with the order

$$E = \\{\\text{Push}(B),\\ \\text{Push}(A),\\ \\text{Pop}() = A,\\ \\text{Pop}() = B\\}$$

After the two pushes the stack contains B and, on top of it, A. The first pop removes A, the second one removes B, and the stack is empty.

In the second execution $c_1$ invokes \`Push(A)\` and then a \`Pop()\` that returns B; $c_2$ invokes \`Push(B)\` and then a \`Pop()\` that returns B. This execution is not linearizable, and it is not sequentially consistent either. B has been pushed once, so two different pops cannot both return it: no ordering of the four operations is a legal execution of a stack, whatever the times of the operations are. An execution like this one satisfies no criterion at all: it is not the behaviour of a stack.

## Sufficient conditions for a linearizable object

### What do the replicas of a linearizable object have to agree on?

The question is how to implement a generic linearizable replicated object, something that is not a register. It is hard, because the replicas must agree on two things:

- on the set of invocations they handle: if replica 1 executes an append, replica 2 must execute it too;
- on the order in which they handle them: two replicas that execute the same appends in two different orders hold two different lists.

It is the problem that total order broadcast solves (lecture 17), and under total order broadcast there is consensus. A first consequence follows at once: a generic linearizable object cannot be implemented in an asynchronous system, not even with 100 processes of which only one may crash, because consensus cannot be solved there (lecture 15).

### Which three conditions are sufficient?

Three conditions on the invocations are enough: if an implementation respects them, the object is linearizable.

- **Atomicity.** Given an invocation, if one replica of the object handles it, then every correct replica of the object handles it. All or nothing: either the operation happens everywhere, or it does not happen at all.
- **Ordering.** Given two invocations, if two replicas handle both of them, they handle them in the same order.
- **Blocking operations.** The client does not see the result of an operation until at least one correct replica has handled it.

The three conditions work together. When the client receives the response, a correct replica has executed the operation; by atomicity every correct replica executes it; by ordering all of them execute it at the same position.

### Are the three conditions also necessary?

No. They are sufficient: an algorithm that guarantees them implements any linearizable object, an atomic list, an atomic tree, whatever one wants. They are not necessary: some special objects are atomic without them.

The example is the atomic register. The three conditions require consensus. The atomic register, instead, can be implemented in an asynchronous system with a majority of correct processes (Read-Impose Write-Majority, lecture 13), a system in which consensus is impossible. So its implementation cannot be using consensus, and it does not satisfy the three conditions. The converse poses no problem: where consensus is available there is a total order broadcast, and a register can be built on it like any other object.

## Active and passive replication

### What are the two techniques that implement a linearizable object?

- **Active replication.** The client contains a piece of the software of the object. It sends each operation to all the replicas, and every replica executes it. With many clients the operations must travel on a total order broadcast: a reliable broadcast is not enough, because two replicas could receive two operations in different orders. So active replication adds little to lecture 17: a total order broadcast in the clients and in the replicas, and nothing more. It is taken up again in the next lecture.
- **Passive replication**, also called **primary-backup**. One of the replicas is the **primary**, a leader; the others are the **backups**. The client talks only to the primary, and the primary takes care of keeping the backups updated.

![Two diagrams side by side. On the left, a grey box Client above an orange box Object Software; three arrows labelled Op go from it to three orange boxes, Replica 1, Replica 2 and Replica 3, placed on the grey circles P1, P2 and Pn. On the right, a grey box Client with an arrow labelled Op to an orange box Primary on the circle P1, which has a crown; curved arrows go from Primary to two orange boxes Backup, on the circles P2 and Pn.](l18-techniques)
The two techniques. On the left, active replication: the client, through its piece of the software of the object, sends each operation to every replica. On the right, primary-backup: the client sends the operation only to the primary, marked by the crown, and the primary updates the backups.

### What are the roles of the primary and of the backups?

The replicas are partitioned into two sets.

- The **primary** is unique: its set is a singleton. It receives the invocations of the clients and sends back the answers, and it is the only replica that interacts with the clients. Given an object $O$, its primary is written $\\mathit{prim}(O)$.
- The **backups** interact only with the primary. They keep a copy of the object, and they are there to guarantee fault tolerance: if the primary crashes, one of the backups steps up, becomes the new primary and starts talking with the clients.

Everything that follows assumes a synchronous system, with the perfect failure detector $\\mathcal{P}$.

## Primary-backup while the primary is correct

### How is an operation executed when no process crashes?

Client $c_1$ wants to append 1 to the list $L$. The primary of the list is $p_1$, and the backups are $p_2$ and $p_3$.

1. The client sends the invocation \`Append(1)\` to the primary.
2. The primary executes the operation on its own copy of the list.
3. The primary sends an \`update\` message with the new list to every backup.
4. Each backup that receives the update stores the new list and sends an acknowledgment to the primary. The links are perfect, but a message can take time, so the primary needs the acknowledgments to know that a backup is updated.
5. When the primary has the acknowledgments of all the backups, it sends the response to the client.

The operation of the client begins with the invocation and ends with the response: the five steps are all inside it.

![Four horizontal arrows: c1 at the top, then p1, labelled Primary of L, and p2 and p3, labelled Backups of L. A long box L.Append(1) on c1. An arrow Append(1) goes from c1 to p1, where a box reads Update L. Two arrows update L go from p1 to p2 and p3; red arrows Ack go back from p2 and p3 to p1, where the label All Acks is written. Then an arrow Ok() goes from p1 up to the end of the box on c1.](l18-normal)
An operation without crashes. The box on $c_1$ is the whole operation, from the invocation to the response: the updates of the backups and their acknowledgments happen inside it. On the slide, Update L in the box is the execution on the copy of the primary, and update L on the arrows is the message to the backups.

Whether the update carries the entire object or only the operation is a detail of the implementation. With operations that are not deterministic, however, it must carry the state, as explained below among the strengths of primary-backup.

If a second client sends \`Append(2)\` while the first operation is in progress, the primary puts the request in a queue, waits for the first operation to complete, and only then processes the second one. Concurrent requests are serialized by the primary.

The three conditions hold:

- **Ordering.** The order in which the primary executes the invocations is the order of the operations on the object: one process decides for everybody.
- **Atomicity.** An operation completes only when all the backups have executed it, because the primary waits for all the acknowledgments.
- **Blocking operations.** The client does not see the response until the primary answers, and the primary answers after the execution on all the replicas.

Without failures there is nothing else to say. One process orders the operations, sends each of them to everybody, waits for everybody, and does not start an operation before the previous one has ended: no concurrency is left in the system.

### What happens when a backup crashes?

The primary updates its copy and sends the update, but backup $p_3$ crashes and never acknowledges. With the pattern above the primary would wait forever, and the client with it. The client is correct and there are correct replicas, so the operation must terminate.

![The same four arrows c1, p1, p2 and p3. The line of p3 ends with a large star, and the arrow update L sent to p3 ends with a small star. Only p2 sends a red arrow Ack to p1. A short red arrow labelled P3 down rises from the line of p1, and then the arrow Ok() goes from p1 to c1.](l18-backup-crash)
The crash of a backup. A star is a crash: the large one on the line of $p_3$, the small one on the update that $p_3$ never handles. The failure detector reports the crash of $p_3$ (P3 down), so acknowledgments and crashes cover all the processes, and the primary answers.

The solution is the usual one with a perfect failure detector. The primary waits until every process is in the set of those that have acknowledged or in the set of those that have crashed:

$$\\mathit{Crashed} \\cup \\mathit{Acks} = \\Pi$$

At that point all the correct replicas have handled the operation, and the primary answers the client.

Handling the crash of a backup is easy. The real difficulty of the algorithm is the crash of the primary.

## Primary-backup when the primary crashes

### In which situations can the primary crash?

The slides distinguish three scenarios.

1. **Scenario 1:** the primary fails after the operation is completed, when it is not handling any operation: it has answered the client, and then it crashes.
2. **Scenario 2:** the primary fails after it has received all the acknowledgments and before the client receives the response.
3. **Scenario 3:** the primary fails while it is sending the update messages, before it has received all the acknowledgments: some backups are updated and some are not.

In all three cases a new primary must be elected among the backups.

### What happens if the primary crashes after answering the client?

It is the lucky case: when the failure occurs, no operation is in progress. The backups run a leader election algorithm, such as the one with a perfect failure detector of lecture 6: one of them becomes the new primary, and the others stay backups. The new primary has the latest copy of the object, so it can answer the new requests at once. In the slides the client then sends its next request, \`L[0]\`, to the new primary.

![Four arrows: c1; p1, labelled Dead Primary; p2, labelled New Primary of L; p3, labelled Backups of L. The operation L.Append(1) runs as before: p1 stores the list with the element 1 and sends update L to p2 and p3, which store the same list; then the red acks, All Acks and Ok() to c1. Then the line of p1 ends with a star. Two dashed vertical lines delimit the label Leader Election. Then c1 starts a read of L at index 0, whose arrow goes to p2.](l18-scenario1)
Scenario 1: the primary crashes (the star) after the response. Between the two dashed lines the backups elect a new primary, $p_2$, which receives the next request of $c_1$, the read \`L[0]\`.

### What happens if the primary crashes after the acknowledgments, before answering the client?

The backups are all updated and a new primary is elected, but the client never receives its response: if nothing is done, it waits forever.

The new primary cannot simply send the response in place of the dead one, because it does not know that the response was never delivered. It is the client that acts. It waits for the response with a timeout, or it monitors the primary, and when the timeout expires it sends the request again, to the new primary. The client does not know whether its operation was executed: it repeats it because it cannot know.

The repetition creates a problem. The new primary sees an \`Append(1)\`, executes it, and the list contains 1 twice. The solution is to make the requests unique: each request carries a pair $(\\mathit{id}_c, \\mathit{ts})$, the identifier of the client and a sequence number chosen by the client (a timestamp in the slides). A request sent again is not a new invocation, so it carries the same pair. The identifier of the client is needed because every client numbers its own requests: client 1 and client 2 both have a request number 0. The new primary recognizes the request as already processed, and it sends back the result without updating the replicas.

![Four arrows: c1; p1, Dead Primary; p2, New Primary of L; p3, Backups of L. The arrow from c1 to p1 is labelled Append(1),ts=0, and the updates to p2 and p3 are labelled update L ts=0. After All Acks the line of p1 ends with a star, and the arrow Ok() ends with another star before reaching c1. After the Leader Election, between two dashed lines, c1 sends Append(1), ts=0 to p2, and an arrow goes from p2 back to c1.](l18-scenario2)
Scenario 2 with the requests made unique. The primary crashes after all the acknowledgments, and its response Ok() is lost with it. After the election $c_1$ sends the same request again, with the same timestamp ts=0, and the new primary $p_2$ recognizes it and answers without updating the backups. The slide shows only the timestamp: the identifier of the client completes the pair $(\\mathit{id}_c, \\mathit{ts})$.

To send back the result, the primary must know it, and the result cannot always be recomputed. Consider an operation on the list that returns the first element and also increments it. On the list $[1, 2]$ it returns 1, and the list becomes $[2, 2]$. A new primary that recomputed the result on its copy would return 2, which is wrong. So the replicas keep, besides the state of the object, the list of the responses already given: for each pair $(\\mathit{id}_c, \\mathit{ts})$, the response. A request whose pair is in the list is answered from the list, as TCP does with a duplicate packet. The list must be kept on all the replicas: if only the primary kept it, it would be lost with the primary.

### What happens if the primary crashes in the middle of an update?

This is the difficult case. In the example of the slides the primary $p_1$ executes \`Append(1)\` and sends the update; the message reaches $p_2$, whose list becomes $[1]$, while the message for $p_3$ is lost when $p_1$ crashes, and the list of $p_3$ stays empty. The backups are in different states.

![Four arrows: c1; p1, Dead Primary; p2 and p3, Backups of L. The arrow Append(1),ts=0 goes from c1 to p1, whose list now contains 1. Two arrows update L ts=0 leave p1: the one to p2 arrives, the list of p2 contains 1 and p2 sends a red ack, which reaches p1 at the star of its crash; the other one ends with a small star before reaching p3, whose list is empty. The box L.Append(1) on c1 never ends.](l18-scenario3)
Scenario 3: the primary crashes while it sends the update. The message for $p_2$ arrives, while the one for $p_3$ is lost (the small star): $p_2$ has $[1]$, $p_3$ has the empty list, written \`L=[]\` on the slide, and the client is still waiting.

The new primary must be the backup with the most updated state, here $p_2$. So the election cannot simply choose, for instance, the process with the lowest identifier: it must take into account how recent the state of each backup is.

If instead no backup received the update, there is no problem. Nobody has the operation, as if it had never been executed; the client, which has no response, sends the request again after its timeout, and for the new primary it is a new request, which it executes.

### Which states can the backups be in after the crash of the primary?

The slides answer with three questions about a list with only two operations, append and get. The backups are $p_2$, $p_3$ and $p_4$, and the only process that crashes is the primary $p_1$.

- **$p_2$ with $[1]$, $p_3$ with $[\\,]$ and $p_4$ with $[1, 2]$: impossible.** The primary would have executed \`Append(2)\` while $p_3$ had not yet executed \`Append(1)\`. A primary terminates an operation only when all the backups are updated, and only then does it start the next one.
- **$p_2$ with $[1]$, $p_3$ with $[\\,]$ and $p_4$ with $[4]$: impossible.** The first operation on the list is the first for everybody. This configuration would mean that the primary sent 1 to one backup and 4 to another one as the same update: the slides say that the primary would be acting in a Byzantine way.
- **The only possibility** is a partition of the backups into two groups, those that have seen the last update and those that have not: for instance $[1]$, $[\\,]$ and $[1]$.

For a generic object each backup keeps a counter of the updates it has seen, \`num_up\` in the slides. All the updates before the last one were completed everywhere, so two counters can differ by at most 1. In the example of the slides the lists are $[1, 3, 4]$, $[1, 3]$ and $[1, 3, 4]$, with counters 3, 2 and 3. The most updated state is the one that has seen more updates: the new primary is a backup with the highest counter.

![The line of p1 ends with a star, labelled Dead Primary. The arrows of p2, p3 and p4 are labelled Backups of L. Above them: the list 1, 3, 4 with num_up=3 on p2, the list 1, 3 with num_up=2 on p3 and the list 1, 3, 4 with num_up=3 on p4.](l18-counters)
The states of the three backups after the crash of the primary, each with its counter of updates, num_up. The last update has reached $p_2$ and $p_4$ and not $p_3$: the counters differ by at most 1.

### How is the most updated backup elected?

The slides give an algorithm. Each process holds four variables:

- \`primary\`, the identifier of the current primary;
- \`Crashed\`, the set of the processes detected as crashed by the perfect failure detector;
- \`update_counter\`, the number of updates the process has seen;
- \`ACKS\`, an array with one set per process. \`ACKS[p]\` collects the messages of the election that replaces $p$, when $p$ is a primary that has crashed: if $p_1$ dies and $p_3$ is elected, the messages of that election are in \`ACKS[1]\`; if later $p_3$ dies, those of the next election are in \`ACKS[3]\`.

\`\`\` Primary-Backup Election Mechanism
Uses:
  BestEffortBroadcast, instance beb;
  PerfectFailureDetector, instance P.

upon event < Init > do
  primary := ⊥;
  Crashed := ∅;
  update_counter := 0;
  ACKS := [∅, ∅, ..., ∅];

upon event < P, Crash | p > do
  Crashed := Crashed ∪ {p};

upon primary ∈ Crashed do
  trigger < beb, Broadcast | [ELECTION, primary, myID, update_counter] >;
  ACKS[primary] := {[ELECTION, primary, myID, update_counter]};
  primary := ⊥;

upon event < beb, Deliver | p, [ELECTION, IDDEADPRIMARY, ID, CNT] > do
  if ACKS[IDDEADPRIMARY] = ∅ then
    Crashed := Crashed ∪ {IDDEADPRIMARY};
    trigger < beb, Broadcast | [ELECTION, IDDEADPRIMARY, myID, update_counter] >;
    primary := ⊥;
  ACKS[IDDEADPRIMARY] := ACKS[IDDEADPRIMARY] ∪ {[ELECTION, IDDEADPRIMARY, ID, CNT]};

upon exists j such that ACKS[j] ∪ Crashed = Π do
  primary := the lowest ID with the highest CNT in ACKS[j];
  ACKS[j] := ∅;
\`\`\`

The three phases of an election:

- **Start.** A process whose failure detector reports the crash of the primary broadcasts an \`ELECTION\` message with the identifier of the dead primary, its own identifier and its counter. It records its own message in \`ACKS\`, and it sets \`primary\` to $\\bot$: for the moment there is no primary.
- **Joining.** A process may learn of the election from a message before its own failure detector reports the crash: its detector is only slower. The first time it receives an \`ELECTION\` message for a dead primary, its set in \`ACKS\` for that primary is still empty: it adds the dead primary to \`Crashed\`, broadcasts its own message, and sets \`primary\` to $\\bot$. Every message received is added to the set. So every process that is alive sends its message, once. (On the slide the message broadcast here carries \`primary\`; in the case described in the lecture it is the same value, and the identifier received is the one that the election is about.)
- **End.** The election for the dead primary $j$ ends when every process has either sent its message or crashed: \`ACKS[j] ∪ Crashed = Π\`, where \`ACKS[j]\` stands for the senders of the messages it contains. The process chooses, among the processes with the highest counter, the one with the lowest identifier, and it empties the set.

The rule of choice is the same at every process. In the slides \`primary\` starts at $\\bot$ for convenience: at the beginning it holds the identifier of the first primary, which every process knows. Alternatively, the first primary can be elected with the same mechanism, by starting from a special value, for instance $-1$, treated as a primary that has crashed.

### What happens if a process crashes during the election?

The processes choose the same primary if they have collected the same messages, and a process that crashes during the election may have sent its message to some processes and not to the others. In the example above, if $p_2$ crashes while it broadcasts its counter 3, a process that has received the message chooses $p_2$, and a process that has not chooses $p_4$.

The algorithm recovers from this. The process that has chosen $p_2$ soon detects its crash, and it starts an election for the dead $p_2$. The others join it, because the test is on their set for $p_2$, which is still empty, and not on the variable \`primary\`; the process that was acting as the new primary stops, since it sets \`primary\` to $\\bot$ as well. If no other process crashes, the second election ends with the same choice everywhere.

### How does the new primary bring the backups on par?

The elected primary cannot start answering requests at once. Atomicity requires that an update is received by all the backups or by none of them (you cannot escape from consensus, the slides remark), and the update of \`Append(1)\` has reached only part of them. Suppose that $p_2$, with $[1]$, is elected while $p_3$ still has $[\\,]$:

- if $p_2$ goes on at once with a new \`Append(2)\`, its list becomes $[1, 2]$ while the one of $p_3$ is still empty: the two counters differ by 2, and the property on which the election relies, that two counters differ by at most 1, is lost;
- when the client of \`Append(1)\` sends its request again, $p_2$ finds the response in its list of responses and answers without updating the replicas; if $p_2$ then crashes, $p_3$ becomes the primary with the empty list, and an operation whose response the client has received is lost.

So the new primary must first make the backups on par:

1. It does not serve the requests of the clients yet: it puts them in a queue.
2. It broadcasts its state, with its counter, to all the backups.
3. A backup that receives a state with a greater counter than its own replaces its state with it; otherwise it does nothing. In any case it acknowledges.
4. When the acknowledgments and the crashes cover all the processes, $\\mathit{Acks} \\cup \\mathit{Crashed} = \\Pi$, the new primary is ready to serve.

In the example of the slides the new primary $p_2$ has $[1, 3, 4]$ with counter 3: $p_3$, which has $[1, 3]$, updates its list; $p_4$, which already has $[1, 3, 4]$, does nothing; both acknowledge.

![The line of p1 ends with a star, Dead Primary. On p2, labelled New Primary, the list 1, 3, 4; two curved arrows update L counter 3 go from p2 to p3 and p4. On p3 the list 1, 3 before the arrow and the list 1, 3, 4 after it; on p4 the list 1, 3, 4 and the text Do nothing. Two red arrows go back from p3 and p4 to p2, where All Acks is written, followed by the text Ready to serve.](l18-on-par)
The new primary $p_2$ brings the backups on par: it sends its state with counter 3; $p_3$, which had $[1, 3]$, takes it, and $p_4$, which already had it, does nothing. Both acknowledge, and with all the acknowledgments $p_2$ is ready to serve.

## Limits and properties of replication

### Can an append-only list be implemented in an asynchronous system?

The question of the slides: implement a list $L$ with only two operations, append and get, in an asynchronous system with $n = 10$ processes and $f = 1$ failure, and you will be paid 100 dollars. Will you gain the money?

No. To show that an object cannot be implemented in a model, it is enough to use it to solve a problem that is known to be impossible in that model; how the object would be implemented does not matter. The append-only list solves consensus:

\`\`\` Consensus on an append-only list
Implements:
  Consensus, instance c.
Uses:
  a linearizable list L with the operations Append and Get.

upon event < c, Init > do
  decided := FALSE;

upon event < c, Propose | v > do
  L.Append(v);

upon L[0] ≠ ⊥ ∧ decided = FALSE do
  decided := TRUE;
  trigger < c, Decide | L[0] >;
\`\`\`

\`L[0]\` is read with the get operation. The list is linearizable, so its first element is the same for everybody: all the processes decide the same value, which is one of the proposed values. A correct process completes its append, so its list is not empty and it decides. Consensus is impossible in an asynchronous system in which one process may crash (FLP, lecture 15), so such a list cannot exist, and the 100 dollars are safe.

### Why is an append-only list universal?

The same list also implements total order broadcast: to broadcast a message, a process appends it; to deliver, a process reads the list from the beginning, and everybody reads the messages in the same order.

More generally, the elements of the list do not have to be values: they can be operations. Every object can be built on the list: an operation on the object is appended, and the state of the object is obtained by executing, from the beginning, the operations in the list. For a set, the list could contain "add 1", "delete 2" and "add 3". Starting from the empty set, the add gives $\\{1\\}$; the delete leaves $\\{1\\}$, because 2 is not in the set; the second add gives $\\{1, 3\\}$. This is why an append-only list is universal: it gives a total order of the operations, and with the total order any object can be simulated.

It follows that, in an asynchronous system, replication is impossible in general: registers and sets can be built, but not much more. In an eventually synchronous system it becomes possible with a majority of correct processes, because consensus can then be solved. The next lecture presents Raft, which does it with the primary-backup approach.

### What are the strengths and the weaknesses of primary-backup?

Strengths:

- **It is easy to understand.** All the operations pass through the primary, which linearizes them. Algorithms that are easy to understand tend to win: most large systems are built as clients and servers, which is hard to get wrong.
- **It works even if the execution is not deterministic.** Operations such as \`getRand()\`, \`currentTimeMillis()\`, or any operation on an external oracle, such as the download of a web page whose content may change from one millisecond to the next, give different results on different machines. If every replica executed them, the replicas would end up in different states. In primary-backup only the primary executes the operation, and it sends the resulting state to the backups. This is also why the update carries the state: the primary cannot tell the backups to execute \`getRand()\`. If the operation returns the random value to the client, the response is kept, as in scenario 2.
- **New backups can be added in a relatively easy way:** a new backup is ready as soon as it receives the state from the primary.
- **The reads can be served locally by the primary.** A read does not change the state, so the primary answers it without contacting the backups, once the update in progress, if there is one, has completed. If the primary crashes before answering, the client asks again.

Weaknesses:

- **Delivering the state changes can be costly:** the primary sends the whole object, and the list grows at every append. After a crash, moreover, the client has to wait for a new primary.
- **The backups are just backups.** They do not share the load: every request goes through the primary, and the bandwidth of the primary bounds the number of requests the system can serve.
- **Scenario 3 is hard to solve in eventually synchronous systems.** Here it was easy because of the perfect failure detector. Raft solves it.
`;export{e as default};