Lecture 26 moves from testing (Lectures 24 and 25), which tries some executions, to **program verification**, which proves a property for all of them. It lists what verification needs (a formal semantics of the language, a specification language, a program logic and a tool), shows how properties are written as **assertions**, **pre- and postconditions** and **loop invariants**, and why loops, method calls on a shared heap and concurrency make the reasoning hard. It then presents the standard technique, **verification condition generation**: a VCGen computes **weakest preconditions** backwards through the control-flow graph, cut at the loop invariants, and hands the resulting formulas to a theorem prover, as a worked example shows step by step. The second part introduces **JML**, the Java Modeling Language: contracts written as special Java comments (`requires`, `ensures`, `signals`, `invariant`, `non_null`, `assert`, `loop_invariant`), the tools that check them at run time or prove them, and the security properties they can express. The third part asks who verifies the verifiers: the answer is a formal semantics of the language in a proof assistant, as in the Mobius project, where the Java Virtual Machine was formalised in **Coq** (Bicolano) and used to prove type checkers, verification condition generators and compilers correct. The slide deck has 46 pages.

## What program verification is (pages 1-7)

### Slide 1 · Title slide

> **Security in Software Applications**
>
> Program Verification

### Slide 2 · Overview

> - Program Verification using Verification Condition Generators
> - JML - a formal specification language for Java
> - Verifying the verifiers
>
> VCGen : a common sub-component of an automated program verifier that synthesizes formal verification conditions by analyzing a program's source code

**Expansion.** The three parts of the lecture. A **verification condition generator** (VCGen) is the part of a program verifier that turns the question "is this annotated program correct?" into a set of purely logical formulas, the **verification conditions**: if all of them are valid (true for every value of their variables), the program satisfies its annotations. The VCGen needs no cleverness, since it follows the structure of the code; the hard part, proving the formulas, is left to a theorem prover (Slide 17). Most deductive verifiers are built this way: ESC/Java2 and OpenJML for Java (Slide 36), the WP plug-in of Frama-C for C, Dafny and Boogie from Microsoft Research, and VCC (Slide 24).

### Slide 3 · Program verification

> - Formally proving (in the mathematical logical sense) that a program satisfies some property
>   - eg that it does not crash, always terminates, never terminates, meets some functional specification, meets some security requirement
>   - for all possible executions: ie all possible inputs, all possible scheduling of parallel threads,....
> - NB in industry, the term verification is used for testing but testing provides only *weaker* guarantees
>   - because testing will only try some executions
>   - except in rare case where you can do exhaustive testing

**Expansion.** Verification gives a guarantee for **every** execution, where testing gives one only for the executions it tries.

- The properties on the slide are of different kinds. *Does not crash* and *meets some security requirement* are typically **safety** properties: something bad never happens. *Always terminates* is a **liveness** property: something good eventually happens. *Never terminates* is what is required of programs that must keep running, such as an operating system or the main loop of a server, for which stopping is the failure (a denial of service).
- *All possible executions* includes all inputs and, for concurrent programs, all the ways in which the scheduler can interleave the threads: a race condition (Lecture 11) may show up in one interleaving in a million, which testing will almost never hit.
- *Verification in industry*: in many companies "verification" is a name for testing ("V&V", verification and validation, is often the name of the test department). In this lecture the word has its mathematical sense: a proof.
- *Weaker guarantees*: in Edsger Dijkstra's famous words (1970), "program testing can be used to show the presence of bugs, but never to show their absence".
- *Exhaustive testing* is a proof by enumeration, possible only when the input space is small: a function of one 32-bit integer has about 4.3 billion inputs, which a computer can try in minutes, and this has been done, for example, to check single-precision floating-point functions on every possible input. With two 32-bit integers the 2⁶⁴ cases are already out of reach.

### Slide 4 · What do we need for program verification?

> 1. a formal semantics of the programming language
> 2. a specification language to express properties
> 3. a logic to reason about programs and specifications
>    - aka a program logic
> 4. a verification tool to support all this
>
> The sub-field of computer science that investigates this is called formal methods

**Expansion.** The four ingredients.

1. A **formal semantics** defines mathematically what every construct of the language does: what `x = x + 1` means for 32-bit integers, when an exception is thrown, what a method call does to the heap. Without it, "the program is correct" has no precise meaning. Semantics come in several styles: *operational* (an abstract machine that executes the program step by step, the style of Slides 44-46), *axiomatic* (the rules of a program logic) and *denotational* (programs as mathematical functions).
2. A **specification language** expresses the properties to prove: assertions, pre- and postconditions, invariants (Slide 6). For Java it is JML (Slides 27-37); for C, ACSL, the language of Frama-C.
3. A **program logic** gives the rules for reasoning about programs together with their specifications. The classic one is **Hoare logic** (Tony Hoare, 1969), whose statements are *Hoare triples* `{P} S {Q}`: if the precondition `P` holds before the statement `S` and `S` terminates, the postcondition `Q` holds afterwards (Lecture 3, Slide 51). Robert Floyd (1967) had introduced the same idea on flowcharts, with assertions attached to the edges of the graph, which is the picture of Slides 19-21.
4. A **verification tool** applies the rules mechanically: the proof of a real program is far too long and detailed to be done, or checked, by hand.

**Formal methods** is the name of the whole field: mathematically based techniques to specify, develop and verify software and hardware.

### Slide 5 · What do we need for program verification?

> For the program

```java
...
x[4] = false;
...
```

> we might want to verify that here `x` is not null and `4` is within the array bounds (and that `x` is a Boolean array)
>
> - Proving absence of runtime exceptions (or, in an unsafe language like C, the absence of undefined behavior) is a great bottom-line specification to start verification!
> - Typing is a simple form of program verification, for a limited and relatively weak class of properties, eg “`x` is a byte array”
>
> A type checker is an automated program verifier for this class of properties.

**Code analysis.** On the slide a green arrow goes from the word "here" to the line `x[4] = false;`.

- *What it does.* The statement stores `false` in the fifth element of the array `x`.
- *What can go wrong.* In Java three conditions must hold for it to execute normally: `x` is not `null` (otherwise a `NullPointerException`), the array has at least five elements, `x.length > 4` (otherwise an `ArrayIndexOutOfBoundsException`), and `x` is an array of booleans (otherwise the program does not even compile). In C the first two failures would be undefined behaviour: a null-pointer dereference, or a write out of bounds, that is, a buffer overflow (Lecture 3).

**Expansion.**

- **Absence of runtime exceptions** is a good first goal because it needs no specification from the programmer: the language itself says what an error is. Yet proving it excludes null dereferences, out-of-bounds accesses, divisions by zero and failed casts, which are behind many vulnerabilities. For C, the corresponding goal is the absence of undefined behaviour, which includes buffer overflows and signed integer overflow; tools such as Frama-C and Astrée prove it for real code (Astrée was used on the flight-control software of Airbus aircraft).
- **Typing as verification.** A type is a specification ("`x` is a byte array"), and a type checker proves automatically that the whole program respects it (Lecture 19, part 2). It covers only a limited class of properties, but it works on every program, needs no annotations beyond the declarations, and is fast enough to run at every compilation; in Robin Milner's words (1978), "well-typed programs cannot go wrong". Program verification extends the same idea to richer properties, at the price of annotations and of much harder proofs.

### Slide 6 · How to specify what we want to verify?

> A common way to write we want to verify is using assertions, ie properties that hold at specific program points

```java
...
// assert x != NULL && x.length > 4;
  x[4] = false;
...
```

> Assertions written as annotations in code are also useful for testing, and for generating bug reports.
>
> For methods or procedures, we can give pre- and post-conditions

**Code analysis.**

- The assertion, written as a comment just before the statement, states exactly the condition of Slide 5 for `x[4] = false;` to be safe: `x` is not null and has more than four elements. The order matters: thanks to the short-circuit `&&`, `x.length` is evaluated only when `x` is not null, so the assertion itself cannot throw an exception.
- `NULL` is C's spelling; the Java literal is `null`. The slides mix the two styles, since the idea is the same in both languages.
- Written as a comment, the assertion is ignored by the compiler, so the program is unchanged; a verifier, or a runtime assertion checker, reads it (Slide 28).

**Expansion.** An **assertion** is a property that must hold whenever execution reaches a given point ("a common way to write we want to verify" means "to write what we want to verify").

- *For verification*, each assertion is a proof obligation: prove that it holds in every execution that reaches it. Once proved, it can be used as an assumption for the code that follows.
- *For testing*, the same assertion is checked at run time and turns a silently wrong state into an immediate, precise failure (in-line testing, Lecture 24, Slide 6; annotations as test oracle, Lecture 25, Slide 5). A failed assertion is also a good bug report, because it says which property failed and where.
- *Pre- and postconditions* are assertions attached to a method. The **precondition** must hold when the method is called: it is an obligation of the caller. The **postcondition** must hold when the method returns: it is an obligation of the method. Together they form a **contract**, the idea of Bertrand Meyer's *design by contract* (the Eiffel language, 1986), on which JML is built (Slides 27 and 30). Contracts make verification **modular**: each method is verified once against its own contract, and each call is verified using only the contract of the method called, not its code (Slides 10-14).

### Slide 7 · How to verify?

> *Is the assertion below always true?*

```java
...
if (x < y) { int z; z = y; y = x; x = z;}
// assert y <= x
```

> *How do you verify this?*
>
> - You follow all paths in the control flow graph, and check that for each path the property holds using normal logical reasoning
>
> Two ways to formalize this reasoning process
>
> - weakest precondition (or strongest postconditions)
> - symbolic execution

**Code analysis.**

- *What it does.* If `x < y`, the three assignments swap `x` and `y`, using `z` as a temporary.
- *Is the assertion true?* Yes, along both paths of the control-flow graph. If `x < y`, after the swap the new `y` is the old `x` and the new `x` is the old `y`, so `y < x`, and in particular `y <= x`. Otherwise `x >= y` already holds, nothing changes, and `y <= x` holds.
- *With weakest preconditions* the same reasoning becomes mechanical. Going backwards from `y <= x` through the swap: before `x = z` the assertion must read `y <= z`; before `y = x`, `x <= z`; before `z = y`, `x <= y`. The `if` then requires `(x < y ⟹ x <= y) ∧ (!(x < y) ⟹ y <= x)`, and both implications are always true: the weakest precondition is `true`, so the assertion holds whatever the initial values.

**Expansion.**

- *Following all paths* works here because there are only two of them. In general the number of paths grows exponentially with the number of `if` statements, and loops make it infinite (Slide 8), so the logical reasoning must be organised so that it does not enumerate the paths one by one.
- The two ways to formalise it:
  - **Weakest precondition** (Edsger Dijkstra, 1975). For a statement `S` and a postcondition `Q`, `wp(S, Q)` is the weakest condition on the initial state that guarantees that `S` ends in a state satisfying `Q`. It is computed backwards with simple rules: `wp(x = e, Q)` is `Q` with `e` substituted for `x`; `wp(S1; S2, Q) = wp(S1, wp(S2, Q))`; for an `if`, `(b ⟹ wp(S1, Q)) ∧ (!b ⟹ wp(S2, Q))`. The **strongest postcondition** goes forwards from the precondition instead (Slide 23).
  - **Symbolic execution** (James King, 1976) runs the program on symbolic values and collects the conditions of each path, as in Lecture 25, Slides 21-23. Testing tools use it to *find* an input for each path; a verifier uses it to *prove* the property along every path.

## Complications: loops, the heap and concurrency (pages 8-16)

### Slide 8 · Complication 1 : cycles

> *Is the assertion below always true?*

```java
...
int i = x-y;
while (i > 0) { y++;
                i--;
              }
// assert y >= x
```

> We can’t follow all paths through the control flow graph, as the graph contains a cycle.
>
> We need a loop invariant.

**Code analysis.**

- *What it does.* `i` starts as the difference `x - y`; the loop increments `y` and decrements `i` until `i` is no longer positive. If `x > y` it runs `x - y` times and ends with `y == x`; otherwise it does not run at all, and `y >= x` already holds.
- *The difficulty.* The assertion is true, but following paths no longer works: the loop can run 0, 1, 2, … times, so the control-flow graph has a cycle and infinitely many paths, and checking some of them proves nothing about the others.
- *The answer*, on the next slide, is a **loop invariant**: a property that holds every time execution reaches the loop test. It summarises all iterations in one formula, so that the loop can be verified without unrolling it.

### Slide 9 · Complication 1 : cycles

> *Is the assertion below always true?*

```java
...
int i = x-y; // so y+i == x
while (i > 0) { y++; // now y+i == x+1
                i--; // now y+i == x
              }
// now i <= 0 (because we exited the while loop)
// and y+i == x (because it is the loop invariant)
//and therefore y >= x
```

> Once we realise that `y+i == x` is a loop invariant, we can split the graph in a finite number of segments, and check that each segments meets the specification

**Code analysis.** The comments are the proof, step by step.

- *Initialisation.* After `int i = x-y;`, `y+i == y+(x-y) == x`: the invariant holds before the first test.
- *Preservation.* Assume `y+i == x` at the start of an iteration. `y++` makes it `y+i == x+1`, and `i--` restores `y+i == x`: the invariant holds again at the next test.
- *Exit.* The loop ends when `i <= 0`, and the invariant still holds, so `y == x - i >= x`: the assertion follows.
- *Segments.* Cutting the graph at the loop test leaves three finite, acyclic pieces: from the start to the loop test (initialisation), the body from test to test (preservation), and from the test to the assertion (exit). Each piece is checked once, with the invariant as an assumption at its start or as an obligation at its end. This is what the slide means by splitting the graph into a finite number of segments, and what a VCGen does automatically (Slides 20-22).
- *Machine integers.* The reasoning uses mathematical integers, but Java's `int` wraps around on overflow. With `x = 2147483647` (the largest `int`) and `y = -1`, `x-y` overflows to `-2147483648`, the loop does not run, and at the end `y == -1 < x`: the assertion fails. The equation `y+i == x` still holds modulo 2³², but `i <= 0` no longer implies `y >= x`. A verifier for real Java must model this, and ESC/Java2, OpenJML and KeY can; this is also why the absence of integer overflow is one of the runtime properties worth proving (an overflow in a size check is the bug of Lecture 8, Slide 31).
- *Termination.* The invariant proves only *partial* correctness: if the loop ends, the assertion holds. Proving that it does end needs a **variant**, a quantity that decreases at every iteration and cannot decrease forever: here `i`, which goes down by one while staying positive. JML writes it as a `decreasing` clause.

### Slide 10 · Complication 2 : modularity & the heap

> Programming languages offer procedure or methods for modularity.
>
> This complicates reasoning

```java
...
x = 5;
p();
// assert x == 5
```

> *Is the assertion always true?*

**Code analysis.** Whether the assertion holds depends on `p` and on where `x` lives: if `p` can reach `x` and changes it, the assertion fails, and from this code alone the verifier cannot tell.

- Replacing the call with the code of `p` does not scale, and it is impossible for recursive methods, for methods overridden in subclasses and for code loaded later. Verification is therefore **modular**: `p` has a contract, and the caller is verified against the contract alone (Slide 6).
- The contract must then also say what `p` may change: a **frame condition**, JML's `assignable` clause (for example `//@ assignable \nothing;` for a method that changes no existing state). The next slides show why the frame is easy to state for local variables and hard for the heap.

### Slide 11 · Complication 2 : modularity & the heap

> If `x` is on the stack, the assertion is always true

```java
  proc m() { int x;
  x = 5; p();
  // assert x == 5
}
```

> because `x` is out of scope for `p()`
>
> - *assuming that we are in a memory-safe language: if p contains buffer overflows, all bets are off!*

**Code analysis.**

- `x` is a local variable of `m` (`proc m()` is pseudo-code for a procedure), stored in `m`'s stack frame. Java cannot take the address of a local variable, so `p` has no way to name or reach `x`: whatever `p` does, `x` is still 5, and the assertion holds without knowing anything about `p`.
- *All bets are off*: in C, `p` could still change `x` through a stray pointer, or through a buffer overflow that writes over `m`'s stack frame (Lecture 3); and if `m` had passed `&x` to some function earlier, `p` could even reach it legitimately. Scope is a guarantee only in a memory-safe language (Lecture 19).

### Slide 12 · Complication 2 : modularity & the heap

> If `x` is on the heap, things become tricky
>
> - even in a safe programming language!
>
> *In Java, will the assertion below always hold?*

```java
x = 5;
o.p();
// assert x == 5
```

**Code analysis.** If `x` is a field (of the current object, or a static field), it lives on the heap, and any code holding a reference to its object can change it. So `o.p()` might change `x`, even though Java is memory-safe: memory safety guarantees that `p` accesses memory only through valid references, not *which* objects it can reach. The next two slides show two ways in which the assertion can fail.

### Slide 13 · Complication 2 : modularity & the heap

```java
class A {
   static int x = 12;    // ie a class field

     public void m() { x = 5;
     o.p();
     // assert x == 5
   }
   ...
```

> *Is the assertion below always true?*
>
> No, because `o.p()` might change `A.x`

**Code analysis.**

- `x` is a **static** field: there is one copy of it, shared by the whole program. It has no access modifier, so it is package-private: any code in the same package can write `A.x = 7;` directly, without holding any reference to an `A` object.
- `o.p()` runs code that may be anywhere: whatever the class of `o`, its method `p`, a method that `p` calls, or an override in a subclass loaded later may assign `A.x`. So the assertion can fail.
- Mutable static fields are global variables: they make modular reasoning, and security, harder. Lecture 21, Slide 9 gives the rule that also applies here: do not rely on package access, make all fields private.

### Slide 14 · Complication 2 : modularity & the heap

```java
class A {
   int x = 12;

     public void m() {
       x = 5;
       o.p();
       // assert x == 5
   }
   ...
```

> Assertion is not guaranteed to hold, because
>
> - `o` might be aliased to `this` and `o.p()` could change `x`
> - `o` might have a reference to `this` and then change `x`, via the reference if `x` is not private, or by invoking a method
> - ...

**Code analysis.** Now `x` is an instance field of the object on which `m` runs, and still `o.p()` can change it:

- *Aliasing.* `o` might be the same object as `this` (for example after `a.o = a;` the call `a.m()` runs with `o == this`). Then `o.p()` is `this.p()`, and `p`, a method of `A` or of a subclass, can assign `x`.
- *A reference to `this`.* `o` might hold a reference to the `A` object, as a listener keeps a reference to the object it serves. Through that reference `p` can write the field directly if `x` is not private (here it is package-private), or call a method of `A` that changes it. This is a **callback**, the pattern of the re-entrancy attack on smart contracts (Lecture 17, Slide 4), where the contract called calls back into the caller before the caller has updated its state.
- To verify `m` modularly, the contract of `p` must say what `p` may modify, and the verifier must know which objects may be aliased. Alias control and ownership (Lecture 22, Slides 9-13) help, by guaranteeing that the internal representation of an object cannot be reached from outside.

### Slides 15-16 · Complication 3 / Complication 3: concurrency & the heap

```java
...
x = 5;
// assert x == 5
```

> (15) *Is the assertion always true?*
>
> (16) *Is the assertion always true?*
>
> No, not if there is another thread running that may also be accessing `x`
>
> The problem, and possible solutions, are very similar to the problem of modular reasoning about procedures/methods.
>
> Solutions include separation logic, implicit dynamic frames, or ownership

**Code analysis.** Page 15 asks the question; page 16 gives a more precise title and the answer. In a concurrent program another thread may run between `x = 5;` and the assertion and write `x`: the assertion can fail even with no call at all. This is the race condition of Lecture 11 and of Lecture 19, Slide 34.

**Expansion.** The problem is the one of Slides 12-14: code that is not in front of us (there a method, here another thread) may change shared state. So the solutions are similar too: all of them state which part of the heap each piece of code may access.

- **Separation logic** (John Reynolds and Peter O'Hearn, around 2001-2002) extends Hoare logic with a *separating conjunction* `P * Q`: the heap can be split into two disjoint parts, one satisfying `P` and the other `Q`. Code that is given only the part containing `x` cannot touch anything else. Its concurrent version lets each thread own a disjoint part of the heap and pass ownership through locks. It is used in industry: Meta's static analyser Infer is based on it.
- **Implicit dynamic frames** (Smans, Jacobs and Piessens, 2009) give code explicit *permissions* to access fields, written `acc(o.x)`, which the verifier tracks as they are passed between methods and threads (used in verifiers such as Chalice and Viper).
- **Ownership** (Lecture 22): every object has an owner (another object, or a thread), and only the owner may access it. Rust applies this idea in a mainstream language: its ownership and borrowing rules allow either one writer or several readers of a value at a time, so data races are rejected at compile time.

## Verification condition generation (pages 17-23)

### Slide 17 · Program Verification using VCGen

> Standard approach for program verification: using Verification Condition Generator (VCGen):
>
> 1. Program is annotated with properties (the specification)
> 2. Verification Condition Generator produces a set of logical properties, the so-called verification conditions
> 3. If these verification conditions are true, the annotations are correct - i.e. the program satisfies the specification

![Lecture 26, page 17](L26_p17.webp "50% 1400x350")

**Figure.** The tool chain, from left to right: the "annotated program" (a yellow scroll, i.e. a document), the "VCgen" tool (a green box), the "verification conditions" it produces (a second yellow scroll) and the "(automated) theorem prover" (a green box), whose answer is "OK / Not OK".

**Expansion.**

- The VCGen applies the rules of the program logic (Slides 21-22); the theorem prover does the reasoning. Today the automated provers are mostly **SMT solvers** such as Z3 (Microsoft Research) and CVC5 (Lecture 25, Slides 21-22). When they fail, some tools let the user finish the proof in an interactive proof assistant such as Coq or Isabelle (Slide 42).
- *OK* means that every verification condition was proved: the program satisfies its annotations, assuming that the tools themselves are correct (Slides 39-46). *Not OK* means that some condition could not be proved, and tools show which one and where in the program it comes from. The cause may be a real bug, a wrong or too weak annotation (often a loop invariant that is not strong enough to be preserved), or a prover that gave up on a valid but hard condition: by Rice's theorem (Lecture 7, Slides 14-20), no tool can decide every such question.

### Slide 18 · Program Verification using VCGen

```java
//@ requires true;
//@ ensures \result > 5;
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
```

> These annotations give a pre- and postcondition that form the specification:
>
> on any input, this method will return a result greater than 5

**Code analysis.** On the slide a blue brace groups the two annotation lines and points to the text on the right. The odd line breaks (`int i =` / `2;` and `j = j +` / `i;`) only come from the narrow column of the slide.

- *Specification.* `requires true` means that there is no precondition: the method must work for every `int j`. `ensures \result > 5` says that the value returned (`\result` in JML) is greater than 5.
- *What it does.* If `j >= 8`, the method returns `j` unchanged. Otherwise it sets `i` to 2 and adds `i` to `j` until `j >= 6*i`, that is `j >= 12`, then returns `j`.
- *Is it correct?* Yes: in the first case the result is at least 8, in the second at least 12. The next three slides show how a VCGen proves it mechanically.
- *Termination and overflow.* `j` grows by 2 at every iteration and the loop stops as soon as `j >= 12`, so it always ends (from `j = -2147483648` it takes about a billion iterations); `j` never exceeds 13, so `j + i` cannot overflow.

### Slide 19 · Verification using VCGen - (1) Program as a graph

```java
//@ ensures \result > 5;
public int example(int j)
{
  if (j < 8) { int i = 2;
    while (j < 6*i){
      j = j + i;
  }
}
return j;
```

![Lecture 26, page 19](L26_p19.webp "50% 958x1159")

**Figure.** The control-flow graph of `example`. From `start` the node `if(j<8)` has two exits: the edge labelled `j<8` leads to `int i=2` and then to the loop test `while(j<6*i)`; the edge labelled `!(j<8)` goes straight to `return j`. From the loop test, the edge `j<6*i` leads to the body `j=j+i`, which goes back to the loop test (the cycle); the edge `!(j<6*i)` leaves the loop for `return j`, which leads to `end`. The edge labels are in green.

**Code analysis.** The method of Slide 18, laid out normally; the `requires true` line is left out because it is the default (Slide 33).

**Expansion.** The **control-flow graph** has a node for each statement or test and an edge for each possible transfer of control, labelled with the condition under which it is taken. Each path through the graph is a possible execution, and the cycle through `j=j+i` is the loop that must be cut by an invariant (Slide 9). Compilers and static analysers work on the same representation (Lecture 7).

### Slide 20 · Verification using VCGen - (2) add assertions

```java
//@ ensures \result > 5;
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
```

> Post: `\result > 5`

![Lecture 26, page 20](L26_p20.webp "50% 960x1216")

**Figure.** The graph of Slide 19 with three nodes now in orange, each with its assertion in red: `start` with the precondition "Pre: true", the loop test `while(j<6*i)` with "Loop inv: i==2", and `end`, whose postcondition "Post: \result > 5" is written under the code on the left of the slide.

**Code analysis.** The new annotation `/*@ loop_invariant i==2; @*/` states the loop invariant: every time the loop test is evaluated, `i` is 2.

- It holds the first time, because `int i = 2` has just been executed, and it is preserved, because the body `j = j + i` does not change `i`.
- It is exactly as strong as needed: at the exit, `i == 2` together with `!(j < 6*i)` gives `j >= 12 > 5`. No invariant about `j` is needed, because the exit condition already bounds `j`.
- JML expects the invariant just before the loop. With the precondition and the postcondition, the graph now has an assertion at its start, at its end and on its only cycle, which is all the VCGen needs (Slide 22).

### Slide 21 · Verification using VCGen - (3) compute VCs and check

![Lecture 26, page 21](L26_p21.webp "50% 1400x1003")

**Figure.** The graph of Slide 20 with the weakest preconditions and the verification conditions. The slide has only the title and this diagram.

- The orange nodes carry the given assertions, in red: "Pre: true" at `start`, "Loop inv: i==2" at the loop test and "Post: \result > 5" at `end`.
- The other nodes, now cyan, carry the computed assertions, in blue: "Compute WP: j > 5" at `return j`, "Compute WP: i==2" at `j=j+i`, "Compute WP: true" at `int i=2` and "Compute WP: true" at `if(j<8)`.
- Three boxes on the left list the verification conditions: "i==2 && !(j<6*i) ==> j>5", "i==2 && j<6*i ==> i==2" and "true ==> true".
- Red check marks on the edges show the steps done. On the three edges where a verification condition arises (from `start` to the `if`, and the two edges that leave the loop test), the check mark is drawn over a red question mark.

**Expansion.** The computation, backwards from the postcondition, with the rules of Slide 7:

- `return j`: the postcondition `\result > 5`, with `j` for `\result`, gives **`j > 5`**.
- `j=j+i`: after the body comes the loop test, where the invariant `i==2` must hold again; substituting `j+i` for `j` does not change it, so the WP is **`i==2`**.
- `int i=2`: it is followed by the loop test too, so the WP is the invariant with `2` for `i`, `2==2`, that is **`true`**.
- `if(j<8)`: `(j<8 ⟹ true) ∧ (!(j<8) ⟹ j>5)`, and the second implication holds because `j >= 8` implies `j > 5`: the WP is **`true`**.
- At the loop test no WP is computed: the invariant stands there instead, and two verification conditions check that it is good enough. If the loop continues, the invariant and the loop condition must imply the WP of the body: `i==2 && j<6*i ==> i==2`, trivially true (the invariant is preserved). If the loop exits, they must imply the WP of `return j`: `i==2 && !(j<6*i) ==> j>5`, true because `j >= 12`.
- At `start`, the precondition must imply the WP of the first node: `true ==> true`.

All three conditions are valid, so the method is correct: every execution that terminates returns a value greater than 5. These are the two kinds of conditions described on the next slide.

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

**Expansion.**

- A *state* here is a node of the graph, a point in the program, and Pₛ is the assertion computed for it: the weakest precondition with respect to everything that follows. The key idea is the defining property of weakest preconditions: if Pₛ holds at s and the program moves to s’, then Pₛ’ holds at s’. Applied backwards from the postcondition, it gives an assertion for every node, as on Slide 21.
- The computation stops at the loop invariants, which cut every cycle, so it always terminates: between cut points the graph is acyclic (Slide 9).
- What is left are the verification conditions. **Pre ⟹ P₀**: the precondition implies what the initial node needs ("true ==> true" on Slide 21). **Loopₛ ⟹ Pₛ** for every loop: the invariant implies what the loop test needs. On Slide 21 the assertion needed at the loop test is `(j<6*i ⟹ i==2) ∧ (!(j<6*i) ⟹ j>5)`, so the implication from `i==2` splits into the two conditions shown there.
- The method is **sound**: if all the conditions are valid, the program meets its specification. But it needs the loop invariants from the programmer, because finding them automatically is undecidable in general; tools can infer simple ones, for example by abstract interpretation (Lecture 7).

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

**Expansion.**

- The **strongest postcondition** of a statement is the most precise property that holds after it, given what held before. Computed forwards from the precondition, it describes all the states the program can be in at each point; the verification conditions then require that it implies the invariants and the postcondition. Following the program forwards with a formula for all possible current states is exactly **symbolic execution** (Lecture 25, Slides 21-23). VCGens more often go backwards, because the weakest precondition of an assignment is a simple substitution, while the strongest postcondition needs an existential quantifier for the value that the variable had before.
- *Pointers*: with aliasing, an assignment to `a.f` may also change `b.f` when `a` and `b` refer to the same object, so every assignment through a reference must take all possible aliases into account (Slides 12-14). Alias control (Lecture 22) limits which aliases can exist, and makes the reasoning simpler.
- *Concurrency*: other threads may interfere at any point (Slides 15-16), and the number of interleavings grows exponentially with the number of threads and statements.

## State of the art (pages 24-25)

### Slide 24 · State-of-art in program verification

> - verification of Microsoft Hyper-V Hypervisor using the VCC program verifier for C [2009]
>   - the motivation to verify this is… security!
> - Info on VCC:
>   http://research.microsoft.com/en-us/projects/vcc/
> - Movie presentation on VCC
>   http://channel9.msdn.com/posts/Peli/Michal-Moskal-and-The-Verified-C-Compiler/

**Expansion.**

- **Hyper-V** is Microsoft's hypervisor: it runs virtual machines, and the Azure cloud and the isolation features of Windows itself are built on it. Its job is to isolate virtual machines from each other (Lecture 10, Slides 24-26): a bug in it can let code in one virtual machine escape and read or control the others, hence the security motivation.
- **VCC** (Verifier for Concurrent C) was developed by Microsoft Research for the Hypervisor Verification Project, part of the German Verisoft XT programme, which annotated and verified the core of Hyper-V: tens of thousands of lines of low-level, concurrent C (Lecture 3, Slide 51 cites the same project). VCC translates annotated C into Boogie, an intermediate verification language, which generates the verification conditions and passes them to the Z3 SMT solver: the architecture of Slide 17.
- Both links are old: Microsoft Research has moved its pages and Channel 9 has been closed. VCC's source code is on GitHub (`microsoft/vcc`), archived in 2021. Michał Moskal, in the video, was one of VCC's developers.
- Other landmarks: the **seL4** microkernel (2009), proved correct in Isabelle/HOL down to its C code; the **CompCert** C compiler (Slide 46); and verified cryptographic code in everyday software, such as Project Everest's HACL* library, used in Firefox and in the Linux kernel, and the arithmetic code generated by Fiat-Crypto, used in Chrome through BoringSSL.

### Slide 25 · State-of-art in program verification

> - A prerequisite for any program verification: we need
>   - meaningful specifications to verify
>   - some convenient notation to write down such specifications, ie. a specification language

**Expansion.** Verification proves that the code meets its specification, so it can be no better than the specification.

- *Meaningful specifications*: a wrong or incomplete specification yields a proof of the wrong property (Lecture 2, Slide 25: proofs are helpful, but inherently incomplete). For security the hard part is often deciding what to specify, since "the system is secure" is not a formula. Some security properties are easy to state: no runtime errors, no buffer overflows, invariants such as "the balance is never negative". Others are not even properties of a single execution: confidentiality as non-interference compares pairs of executions (Lecture 20).
- *A specification language* provides the notation, with a precise meaning that tools can check: JML for Java (the next part), ACSL for C, the contracts of Dafny, or TLA+ for designs, which Amazon Web Services has used to find subtle bugs in the designs of its distributed systems.

## JML (pages 26-33)

Page 26 is a section divider: under the title "State-of-art in program verification" it repeats two points of the overview, "Program Verification using Verification Condition Generators" in grey and "JML - a specification language for Java" in black, to mark the start of the part on JML.

### Slide 27 · JML

> - formal specification language for Java
>   - Properties can be specified in Design-By-Contract style, using pre/postconditions and invariants
>   - Not specifically designed for specifying security properties, but can be used for it
> - Various tools to check JML specification by eg
>   - runtime checking
>   - program verification

**Expansion.** The **Java Modeling Language** (JML), started by Gary Leavens and colleagues at Iowa State University at the end of the 1990s, is the standard specification language for Java, shared by many tools.

- *Design by contract*: classes and methods carry contracts (Slide 6), as in Bertrand Meyer's Eiffel, where contracts are part of the language. Java has no contracts, so JML adds them in comments (Slide 28).
- *Not designed for security*: JML is a general language for functional properties, but many security properties can be stated as such: assumptions on input, invariants, the absence of exceptions (Slide 37).
- *Tools*. **Runtime checking** compiles the specification into checks executed with the program (the runtime assertion checker of OpenJML, and the older `jmlc`), useful during testing (Lecture 25, Slide 5). **Program verification** proves it for all executions: ESC/Java2, OpenJML, KeY (Slide 36). Other tools generate unit tests that use the specifications as their oracle (JMLUnit).

### Slide 28 · to make JML easy to use

> - JML annotations are added as special Java comments, between `/*@ .. @*/` or after `//@`
> - JML specs can be in .java files, or in separate .jml files
> - Properties specified using Java syntax, extended with some operators
>
>   `\old( ), \result, \forall, \exists, ==>` , .. and some keywords
>
>   `requires, ensures, invariant, ....`

**Expansion.**

- *Special comments*: an ordinary Java compiler ignores comments, so the annotated program compiles and runs unchanged; JML tools read the comments whose first character is `@`. SAL annotations for C use a similar idea (Lecture 25, Slide 5).
- *Separate .jml files* specify code whose source cannot or should not be changed, such as the classes of the Java library: OpenJML comes with specifications of many classes of `java.lang` and `java.util`.
- *Java syntax*: specifications are Java boolean expressions, so programmers need not learn a new logic notation. They may only use expressions without side effects (methods marked `pure`), so that checking a specification can never change the behaviour of the program.
- *Operators*:
  - `\old(e)`: the value of `e` in the pre-state, when the method was called (used in postconditions);
  - `\result`: the value returned by the method;
  - `\forall` and `\exists`: quantifiers, for example `(\forall int i; 0 <= i && i < a.length; a[i] != null)` (Slide 35);
  - `==>`: logical implication (and `<==>`, equivalence).
- *Keywords*: `requires` (precondition), `ensures` (postcondition) and `invariant` (class invariant), plus others such as `signals` (Slide 31), `assignable` (the frame condition of Slide 10), `pure`, `assert` and `loop_invariant` (Slide 35).

### Slide 29 · Example JML

```java
public class ChipKnip{
  private int balance;
//@ invariant 0 <= balance && balance < 500;

//@ requires amount >= 0;
//@ ensures balance <=old(balance);
//@ signals (BankException) balance == \old(balance);
  public debit(int amount) {
 if (amount > balance) {
         throw (new BankException("No way"));}
    balance = balance - amount;
}
```

**Code analysis.**

- *The class.* `ChipKnip` models an electronic purse: Chipknip was the electronic purse on the chip of Dutch bank cards (1995-2015), a smart-card application. The field `balance` holds the money on the card.
- *Invariant*: `0 <= balance && balance < 500` must hold in every visible state of every `ChipKnip` object, that is, before and after every call of a public method: the purse can never be negative or hold 500 or more.
- *Contract of `debit`*:
  - `requires amount >= 0`: the caller must not ask to debit a negative amount;
  - `ensures balance <= \old(balance)`: after a normal return, the balance has not grown;
  - `signals (BankException) balance == \old(balance)`: if the method throws a `BankException`, the balance is unchanged.
- *The method satisfies it.* If `amount > balance`, it throws the exception before touching `balance`. Otherwise `0 <= amount <= balance`, so the new balance `balance - amount` lies between 0 and the old balance: the postcondition and the invariant hold.
- *Why the precondition matters for security.* Without `requires amount >= 0`, `debit(-100)` would *add* 100 to the purse, and could even push the balance past the limit of the invariant: the classic negative-amount bug, a failure of input validation (Lecture 5). With the precondition, the verifier checks that no caller can pass a negative amount; the alternative is to make `debit` reject it.
- *A weak postcondition.* `balance <= \old(balance)` is also satisfied by a method that does nothing, or that debits too much. The precise contract is `ensures balance == \old(balance) - amount;`: a specification can be correct and still say less than we want (Slide 25).
- *Slips on the slide*:
  - `<=old(balance)` lacks the backslash: JML writes `\old(balance)`, as in the next line;
  - `debit` has no return type (`public void debit(int amount)` is meant);
  - if `BankException` is a checked exception, `debit` must declare `throws BankException`, which Slide 31 adds;
  - on the slide the minus sign in `balance - amount` is an en dash, which would not compile; in real Java it is the ASCII `-`.

### Slide 30 · JML basics

> - preconditions `requires`
> - postconditions `ensures`
> - exceptional postconditions `signals`
> - (object) invariants `invariant`
>   - must be established by constructors
>   - must be preserved by methods
>     - i.e. assuming invariant holds in pre-state, it must hold in the post-state

**Expansion.**

- `requires` is the caller's obligation and the method's assumption; `ensures` is the method's obligation after a normal return; `signals` its obligation after an exceptional return (Slide 31); `invariant` a property of every object of the class.
- An object invariant must be **established** by every constructor, because it must hold as soon as the object is available, and **preserved** by every method: if it holds when the method is called, it holds again when the method returns, normally or with an exception. Inside a method the invariant may be broken temporarily, in the middle of an update. That is the dangerous moment for callbacks (Slide 14; Lecture 17): if the method calls out while its invariant is broken, the code called may see, or exploit, an inconsistent object.
- Invariants are a natural way to state security properties of data: the balance is within its limits, the number of wrong PIN attempts is at most 3, a password field is never `null`.

### Slide 31 · Exceptional postconditions: signals

```java
//@ requires ….
//@ ensures)…
 //@ signals (BankException) balance == \old(balance);
  public debit(int amount) throws BankException {
 if (amount > balance) {
         throw (new BankException("No way"));}
    balance = balance - amount;
}
```

> But ignored this for the exercise. There you can always prove that no exceptions can be thrown.
>
> JML convention: a method may only throw exceptions that are explicitly listed in the throws clause. (Java allows implicit Runtime- exceptions, eg Nullpointer- and ArrayIndexOutofBound; JML does not!)

**Code analysis.**

- The `signals` clause applies when the method ends by throwing a `BankException` (or a subclass): then `balance == \old(balance)`, the purse is unchanged. The `ensures` clause applies only to normal termination. Together they cover both outcomes, and here they say that a failed debit leaves no trace: the data stays consistent when an error occurs (Slide 37).
- The header now declares `throws BankException`.
- *Slips*: the first two lines stand for the clauses of Slide 29 (`….` marks what is left out), and `//@ ensures)…` has a stray parenthesis; `debit` still has no return type, and on the slide the minus sign is again an en dash.

**Expansion.**

- The exercise is the practical exercise of the original course: there every method can be proved not to throw exceptions, so no `signals` clauses are needed ("ignored" stands for "ignore").
- *The JML convention*: Java lets any method throw unchecked exceptions (subclasses of `RuntimeException`, such as `NullPointerException` and `ArrayIndexOutOfBoundsException`, which the slide shortens to "Nullpointer-" and "ArrayIndexOutofBound") without declaring them. JML does not: by default a method may only throw the exceptions listed in its `throws` clause (the default `signals_only` clause). So a verifier must prove that no other exception can occur, which is the absence of runtime exceptions of Slide 5: verifying even a simple method reveals every possible null dereference and out-of-bounds access in it.

### Slide 32 · non_null

> - Lots of invariants and preconditions are about reference not being null, e.g.
>   `int[] a; //@ invariant a != null;`
> - Therefore there is a shorthand
>   `/*@ non_null @*/ int[] a;`
> - But, as most references are non-null, some JML tools adopt this as default, so that only *nullable* fields, arguments and return types need to be annotated, e.g.
>   `/*@ nullable @*/ int[] b;`
> - we can adopt JSR308 Java tags for this
>   `@Nullable int[] b;`

**Expansion.**

- Null dereferences are among the most common errors in Java programs. Tony Hoare, who introduced null references in ALGOL W in 1965, called them his "billion-dollar mistake" (2009).
- `/*@ non_null @*/` is shorthand for an invariant (on a field) or a precondition (on a parameter) stating that the reference is not `null`; on a method, it is the postcondition that the method never returns `null`.
- *Non-null by default*: studies of real Java code found that most reference declarations are meant to be non-null, so annotating only the exceptions with `nullable` is less work, and safer, because a forgotten annotation errs on the strict side. Current JML takes this default, and so do modern languages: Kotlin and Swift distinguish `String` from `String?`, and C# 8 (2019) added nullable reference types.
- *JSR 308* (Java 8, 2014) allows annotations on any use of a type, such as `@Nullable int[] b;` or `List<@NonNull String>`. The Nullness Checker of the Checker Framework uses them to prove at compile time that no `NullPointerException` can occur: a type system (Lecture 19, part 2) rather than full verification.

### Slide 33 · Defaults and conjoining specs

> - Default pre- and postconditions

```java
//@ requires true;
//@ ensures true;
```

> can be omitted

```java
//@ requires P
//@ requires Q
```

> means the same as

```java
//@ requires P && Q;
```

**Code analysis.**

- `requires true` (no assumption) and `ensures true` (no promise about the result) are what a method without a specification has, so they can be omitted. Even then the method is not free of obligations: it must preserve the invariants and throw only the exceptions it declares (Slide 31).
- Several clauses of the same kind are conjoined: two `requires` clauses mean that both conditions must hold. (The first two lines lack the final `;`.)

## Using JML (pages 34-37)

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

**Expansion.**

- *Documentation*: a JML contract cannot be vague ("returns a positive number" becomes `ensures \result > 0;`), and tools parse and type-check it, so it cannot drift away from the code as easily as an ordinary comment: when the code changes, checking reveals the contracts that no longer hold. Writing down an **assumption** also makes the corresponding **obligation** explicit: the precondition of a method is an obligation for every caller.
- *Runtime assertion checking* executes the specifications with the program during testing (Lecture 24, Slides 6-7; Lecture 25, Slide 5): every test then checks the whole specification, not only the outputs its author thought of.
- *Compile-time analysis* ranges from lightweight checking (ESC/Java looks for likely errors, and by design is neither sound nor complete) to full verification, with proofs for every execution (KeY).

### Slide 35 · assert and loop_invariant

> *Inside* method bodies, JML allows
>
> - assertions

```java
/*@ assert (\forall int i; 0<= i && i< a.length;
                     a[i] != null );
@*/
```

> - loop invariants

```java
  /*@ loop_invariant 0<= n && n < a.length &
              (\forall int i; 0<= i & i < n;
                     a[i] != null );
@*/
```

The "23" at the bottom right of the slide is a page number left over from an older version of the deck.

**Code analysis.**

- *Assertion*: at that point every element of `a` is non-null. JML's `\forall` has three parts separated by semicolons: the bound variable (`int i`), its range (`0 <= i && i < a.length`) and the property (`a[i] != null`).
- *Loop invariant*, for a loop that checks or fills the array with the counter `n`: `n` is within the bounds, and all the elements before position `n` are non-null. When the loop has covered the whole array, it gives the assertion above.
- *A subtle slip*: a loop invariant must hold at every evaluation of the loop test, including the last one, when the loop ends. In the usual loop `for (n = 0; n < a.length; n++)` the counter is then equal to `a.length`, so the invariant must say `n <= a.length`; with `n < a.length` the verifier would report that the invariant is not preserved (and for an empty array it would not even hold at the start). Getting invariants exactly right is part of the work.
- The single `&` is Java's non-short-circuit "and"; on booleans it means the same as `&&` here, since neither side can throw an exception or has side effects.

### Slide 36 · assert and loop_invariant

> - Program verification tools, such as ESC/Java2 (or KeY, Krakatoa, ...) can do program verification of JML-annotated Java code
>   - there is a limit to what fully automated tools, such as ESC/Java2, can verify
>   - eg. they will not be able to prove Fermat's Last theorem
> - So far, only really feasible for small programs
>   - incl. realistic Java Card smart card applications
>
> In addition to doing the verification, which is a lot of work, a bottleneck is expressing the security property you want to verify

**Expansion.**

- The tools:
  - **ESC/Java2** continues ESC/Java ("Extended Static Checking for Java", Compaq Systems Research Center, 2002). It is fully automatic and checks JML-annotated code with a theorem prover, mainly for runtime errors and simple contracts. Its successor is **OpenJML**, which uses modern SMT solvers.
  - **KeY** (Karlsruhe, Darmstadt and Chalmers) aims at full functional correctness, with automatic and interactive proofs. In 2015, while trying to verify OpenJDK's sorting algorithm (TimSort, used by `Collections.sort`) with KeY, researchers found a bug that made it crash on certain inputs, and showed that an earlier fix of the same bug did not work: an error in code run billions of times every day.
  - **Krakatoa** translates Java programs annotated in a JML-like language into the Why platform, which passes the verification conditions to several provers.
- *Limits of automation*: provers handle well the simple arithmetic and logic of most verification conditions, but not deep mathematics. Fermat's Last Theorem (no positive integers satisfy `aⁿ + bⁿ = cⁿ` for `n > 2`) resisted mathematicians for more than 350 years, until Andrew Wiles' proof (1994); a program whose correctness depended on it would be beyond any automatic tool.
- *Small programs*: at the time, verification was practical for small programs such as Java Card applets, which are small, security-critical, and run on millions of cards. In 2007 Gemalto obtained a Common Criteria certificate for a Java Card platform whose design had been modelled and proved in Coq, at the highest assurance level (EAL7) for that part of the evaluation. Since then verified systems have grown (Slide 24), but full verification is still expensive and reserved for critical components.
- *The bottleneck* repeats Slide 25: writing down the security property is often harder than proving it.

### Slide 37 · JML for security

> JML can be used to specify for instance
>
> 1. which - if any - exceptions can be thrown incorrectly/not handling errors common source of security problems
> 2. security-critical invariants to be preserved even when exceptions occur
> 3. assumptions on input the application relies on
> 4. any property expressible by security automaton
>
> Simply trying to verify that a program throws no exceptions - or just no Nullpointer-exceptions - will expose many (implicit) invariants and assumptions on input

**Expansion.** Four kinds of security properties that JML can state:

1. **Exceptions.** Exceptions thrown when they should not be, or not handled, are a common source of security problems: an unhandled exception can stop a server (denial of service) or leak internal details in an error message (Lecture 24, Slide 10), and a security check whose exception is caught and ignored fails open (Lecture 10, Slide 38). `signals` clauses and the ban on undeclared exceptions (Slide 31) make every exceptional path explicit.
2. **Invariants even when exceptions occur.** An attacker who can make an operation fail halfway may leave the data inconsistent: money debited but not credited, a counter of wrong PIN attempts not incremented. The invariant must also hold on exceptional exits, as the `signals` clause of Slide 31 guarantees for the purse.
3. **Assumptions on input**, written as preconditions: `requires amount >= 0` (Slide 29) is input validation written as a specification, and the verifier checks that every caller respects it, or points out the callers that pass unvalidated input (Lecture 5).
4. **Security automata** (Fred Schneider, 2000) describe policies about sequences of events as a finite-state machine that rejects the bad sequences: for example "no network send after a file has been read", or, on a smart card, "a debit is allowed only after a successful PIN check, and the card blocks after three wrong attempts". In JML such an automaton becomes a field (often a specification-only *ghost* field) holding the current state, preconditions that allow each operation only in the right states, and postconditions that update the state.

The last sentence is the practical lesson: just trying to prove that a program throws no exceptions forces the programmer to write down the invariants and input assumptions that the code silently relies on, and each of them is a place where a check may be missing.

## Verifying the verifiers (pages 38-41)

Page 38 is a section divider: the overview of Slide 2 again ("Program Verification using Verification Condition Generators", "JML - a specification language for Java", "Verifying the verifiers"), with the first two points in grey and "Verifying the verifiers" in black.

### Slide 39 · Verifying the verifiers?

> - (How) can we know that a verification condition generator - or any other verification tool - is correct?
> - More generally, how can we know that any program analysis tool is correct ?
>
> E.g.
>
> - a type checker
> - program optimisations performed by a compiler
> - a whole compiler

**Expansion.** A verifier is a program, and it can have bugs. If it is **unsound** it may answer "OK" for a wrong program, and the proof only gives false confidence. The same holds for every tool on which a security argument relies: they are all part of the trusted computing base (Lecture 1, Slide 59; Lecture 19, Slide 26).

- **A type checker**: a bug in Java's bytecode verifier, or a flaw in the type system itself, makes type confusion possible, and with it the escape from the sandbox (Lecture 19, Slides 26-28).
- **Compiler optimisations** can remove a check that they consider useless. In 2009 a Linux kernel driver (`tun`) dereferenced a pointer before checking it for `NULL`; GCC concluded that the pointer could not be `NULL` and deleted the check, which made the bug exploitable for privilege escalation (CVE-2009-1897). Since then the kernel is compiled with `-fno-delete-null-pointer-checks`. In the same way, a compiler may delete the `memset` that clears a password from memory before the buffer is freed, because the buffer is never read again (dead-store elimination, CWE-14).
- **A whole compiler**: if the compiler is wrong, a proof about the source code says nothing about the code that actually runs. Ken Thompson's "Reflections on Trusting Trust" (Lecture 2, Slides 7-9) shows the extreme case: a compiler that inserts a backdoor on purpose and hides it from inspection of its own source.

### Slide 40 · Basis for such verification?

> - How do we define what it means for a program verification tool to be correct?
> - With respect to what can we define correctness?
> - Ultimately, the basis for this is a formal semantics of the programming language,
>   - i.e. some model that describes the meaning of programs, by giving the meaning of all programming language constructs
> - The broader research field of formal methods studies techniques to produce such models and verify properties of them - using tools (e.g. theorem provers)

**Expansion.** To prove a tool correct, "correct" must be defined precisely, and the definition comes from the **formal semantics** of the language:

- a **verifier** is sound if, whenever it answers "OK", every execution allowed by the semantics satisfies the specification;
- a **type checker** is sound if every program it accepts runs, according to the semantics, without type errors (Lecture 19, Slide 30);
- a **compiler** is correct if the compiled program behaves, according to the semantics of the target language, as the source program does according to the semantics of the source language (Slide 46).

Such proofs are long and full of cases, so they are done in a **theorem prover** that checks every step (Slides 42-43). The semantics itself must also be validated against reality: an executable semantics can be run on test programs and its results compared with those of a real implementation, as was done for the formal Java Card semantics of Gilles Barthe and others (2001), checked against Sun's reference implementation.

### Slide 41 · Example approach in Mobius project

> - certified program verification (and PCC) for sequential Java
> - basis for everything
>   - formal operational semantics in Coq: Bicolano
> - certified executable checkers
>   - for *specific* safety properties
>     - eg. an information flow analysis
> - certified Verification Condition Generator (VCGen)
>   - for *more general* properties expressible in JML

**Figure.** The logo of the Mobius project, on the right of the slide (not reproduced).

**Expansion.**

- **MOBIUS** ("Mobility, Ubiquity and Security", 2005-2009) was a European research project (Sixth Framework Programme) coordinated by INRIA, with Gilles Barthe as coordinator, on the security of Java applications downloaded to mobile phones (Java ME, the MIDP profile).
- **Proof-carrying code** (PCC, George Necula and Peter Lee, 1996): the producer ships the code together with a proof, a *certificate*, that it satisfies the consumer's security policy; the consumer, for instance a phone, only has to *check* the proof, which is much easier than finding it and needs only a small trusted checker. Trust then rests on the proof, not on who signed the code. Java's bytecode verifier is a simple case of the idea: since Java 6, class files carry type information for each branch target (the stack map frames), and the verifier only checks it.
- **Certified** means that the tools themselves are proved correct in Coq, with respect to the formal semantics of the JVM, **Bicolano** (David Pichardie and others), and that runnable checkers are extracted from the proofs (Slide 42). Two kinds were built:
  - checkers for *specific* properties, which are fully automatic, such as a type checker for information flow in bytecode (Barthe, Pichardie and Rezk), which enforces non-interference (Lecture 20);
  - a verification condition generator for any property that can be written in JML, which needs proofs in return.

## Formal semantics in Coq (pages 42-46)

### Slide 42 · The Coq theorem prover

> - Coq is a mechanical proof assistant based on higher order type theory
> - This type theory allows
>   - definition of mathematical objects & concepts
>   - formulation and proving of associated theories
>   - computations on the mathematical objects
>     - ie it includes a functional program language
> - Coq characteristics
>   - \+ Very expressive
>   - \+ Small TCB: completed proofs can be represented as proof objects that can be checked by small proof checker
>   - \- Little automation
>     - \- esp. compared to fast SAT solvers

**Expansion.**

- **Coq**, developed at INRIA since the 1980s, is a *proof assistant*: the user writes definitions and theorems and builds the proofs interactively, with commands called tactics, while Coq checks every step. In 2025 it was renamed **the Rocq Prover** (version 9.0).
- Its logic, the *Calculus of Inductive Constructions*, is a higher-order type theory in which propositions are types and proofs are programs (the Curry-Howard correspondence). Hence the three uses on the slide: define mathematical objects (numbers, lists, the states of a virtual machine), prove theorems about them, and compute with them, because definitions are programs in a functional language that can be run, or *extracted* to OCaml or Haskell. This is how a checker proved correct in Coq becomes a real program (Slide 41).
- **Small TCB**: however a proof is found, with tactics and automation, the result is a proof term that a small kernel checks again. Only that kernel must be trusted, not the large system around it (the *de Bruijn criterion*).
- **Little automation**: SAT and SMT solvers (Slide 17; Lecture 25, Slides 21-22) answer automatically, but only for decidable fragments of logic. In Coq the user guides the proof, which is laborious but goes much further.
- Coq's best-known results include the formal proofs of the four-colour theorem (Georges Gonthier, 2005) and of the Feit-Thompson theorem (2012), and the verified C compiler CompCert (Slide 46). Other proof assistants used for verification are Isabelle/HOL (for seL4) and Lean.

### Slide 43 · The Coq theorem prover

> Basis for everything: a formal language semantics of Java
>
> - operational semantics for Java bytecode,
>
> which formalises

![Lecture 26, page 43](L26_p43.webp "25% 457x553")

> in theorem prover Coq

**Figure.** Between "which formalises" and "in theorem prover Coq" the slide shows the cover of the book *The Java Virtual Machine Specification*, Second Edition, by Tim Lindholm and Frank Yellin (The Java Series, Java 2 Platform): the official definition of the JVM, written in English, which Bicolano turns into Coq definitions. The cover shows a purple car with its engine exposed and the caption "… from the Source", with the Sun and Java logos.

**Expansion.**

- The **JVM specification** defines the class-file format, the bytecode instructions and the bytecode verifier in prose and pseudo-code. Like any informal text it can be ambiguous or incomplete, and formal studies of the JVM found real problems in it, notably in the verification rules for the subroutine instructions `jsr` and `ret`, which recent class files may no longer use.
- Formalising the **bytecode**, rather than the Java source, has two advantages: it is what actually runs, so proofs about it are not undermined by the compiler (Slide 39), and its instructions are fewer and simpler than the constructs of the source language. It also suits proof-carrying code, where the consumer receives bytecode (Slide 41).
- *Operational semantics*: the meaning of each instruction is a transition from one machine state to the next; the state is described on the next slide.

### Slide 44 · Bicolano Java semantics: the JVM state

> - JVM state can be formalised as
>   `(h, (m,pc,os,l), cs)`
>   - heap `h`
>   - current stack frame `(m,pc,os,l)` consisting of
>     - method name `m`
>     - program counter `pc`
>     - operand stack `os`
>     - local variables `l`
>   - call stack `cs`
>     - list of stack frames
> - special JVM states needed for exceptional states
>   `((h, (m,pc,exp,l),cs)`
>
> where `exp` is location of exception object (on the heap)

**Expansion.** The state of the JVM is a tuple:

- `h`, the **heap**: all objects and arrays, each with its class and the values of its fields;
- the **current stack frame** `(m,pc,os,l)`: the method being executed `m`; the **program counter** `pc`, the position of the next bytecode instruction in `m`; the **operand stack** `os`, from which bytecode instructions take their operands and on which they leave their results (the JVM is a stack machine: `iadd` pops two integers and pushes their sum); and the **local variables** `l`, the parameters and locals of `m`, numbered;
- `cs`, the **call stack**: the frames of the methods that called `m` and are waiting for it to return.

Each instruction is then a rule relating a state to the next. For example, `iadd` at `pc` with an operand stack `v2 :: v1 :: rest` leads to `pc + 1` with the stack `(v1 + v2) :: rest`, everything else unchanged, the addition being on 32 bits. In an **exceptional state** the operand stack is replaced by `exp`, the location on the heap of the exception object being thrown; the semantics then looks for a handler in the current method and, if there is none, pops the frame and continues in the caller. (The second tuple on the slide has one opening parenthesis too many.)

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

**Expansion.** The technique of Lecture 19, Slide 30, applied to the JVM:

- A **defensive** virtual machine keeps the type of every value at run time and checks it before every instruction: `iadd` checks that its two operands are integers, `getfield` that the reference points to an object of the right class. It never misinterprets data, but it is slow.
- The **normal** virtual machine trusts the code: it assumes that values have the right types and performs only the checks that cannot be done in advance, those required for non-nullness, array bounds and downcasts (which throw `NullPointerException`, `ArrayIndexOutOfBoundsException` and `ClassCastException`). Real JVMs work this way.
- The **bytecode verifier** (bcv) checks the types once, when a class is loaded. Its **soundness** proof shows that every program it accepts runs in the same way on both machines: the defensive checks would never fail, so leaving them out is safe. If the proof failed, there would be a program that the verifier accepts and on which the normal VM confuses types, which is exactly the kind of attack of Lecture 19, Slides 27-28. For Java Card, Barthe and others defined such machines in Coq and proved the correspondence (2001-2002); they called the normal machine "offensive".

### Slide 46 · Verifying a compiler

> By defining two formal operational semantics
>
> 1. for source code
> 2. for byte code (or machine code)
>
> one can formally verify the correctness of a compiler C, by proving the following diagram commutes:

![Lecture 26, page 46](L26_p46.webp "50% 1213x375")

**Figure.** Two horizontal arrows. At the top, in blue (the colour of "for source code"), an arrow labelled *M* goes from *S*₀ to *S*ₙ: the source program *M* runs from an initial to a final state according to the source semantics. At the bottom, in green (the colour of "for byte code"), an arrow labelled *C(M)* goes from *S*₀ to *S*ₙ: the compiled program runs according to the bytecode semantics. The vertical sides of the square, a "~" between the two *S*₀ and one between the two *S*ₙ, are in the PDF but printed in white, so they are not visible.

**Expansion.** The diagram **commutes** if the two ways around it agree: starting from corresponding initial states (*S*₀ ~ *S*₀), running *M* with the source semantics and running *C(M)* with the bytecode semantics lead to corresponding final states (*S*ₙ ~ *S*ₙ). The relation ~ says when a source state and a bytecode state represent the same situation: the same values of the variables, the same objects on the heap. Proving this for every program *M* proves the compiler correct: it preserves the meaning of every program.

- The best-known verified compiler is **CompCert** (Xavier Leroy and others, from 2005), a C compiler proved correct in Coq with exactly this kind of theorem, from C down to the assembly of several processors (PowerPC, ARM, RISC-V, x86). When random program generators were used to test C compilers (Csmith, 2011), they found hundreds of bugs in GCC and LLVM, but none in the verified parts of CompCert.
- A verified compiler answers part of the question of Slide 39: the properties proved on the source code also hold for the code that runs. It does not fully answer Ken Thompson's attack, since the compiler's own executable must still come from a trusted build; an independent check is David Wheeler's *diverse double-compiling* (Lecture 2, Slide 8).
