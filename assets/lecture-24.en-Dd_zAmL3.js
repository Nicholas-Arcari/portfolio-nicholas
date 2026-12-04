var e=`Lecture 24 asks how the testing that every project already pays for can serve secure programming. It goes through eight kinds of testing, roughly in the order of the development process, and says for each what it can catch from the security point of view: **scenario testing** checks with abuse and misuse cases that the requirements foresee attacks; **specification testing** proves that the specification itself is complete and correct; **in-line testing** checks invariants with assertions while the program runs, with costs that usually make it disappear in deployed code; **unit testing** is the place for low-level mistakes such as buffer overflows; **human interaction testing** looks at how the user interface leads users to security decisions; **integration testing** finds components that disagree on who does authentication and access control; **acceptance testing** puts the customer, or a reviewer the customer trusts, in charge; **final testing** feeds the whole program random or grammar-generated input (fault injection), which is where fuzzing, the subject of Lecture 25, comes from. Four question slides (4, 8, 14 and 15) check the main points; where the slide does not give the answer, the notes do. The slide deck has 15 pages.

## Testing in secure programming (pages 1-2)

### Slide 1 · Title slide

> **Security in Software Applications**
>
> Testing

### Slide 2 · Testing

> - Testing is a costly part of development efforts
> - How are these testing efforts used in secure programming?
>   - Scenario testing
>   - Specification testing
>   - In-line testing
>   - Unit testing
>   - Integration testing
>   - Human interaction testing
>   - Final testing
>   - Acceptance testing

**Expansion.** Testing is expensive: Glenford Myers' classic estimate (*The Art of Software Testing*, 1979) was that it takes about half of the elapsed time and more than half of the cost of a project. Since the effort is spent anyway, the question of the lecture is how to make it pay for security as well, by adding security checks to each kind of test the project already runs instead of treating security as a separate phase at the end.

- The eight kinds follow the life cycle: scenarios check the **requirements**, specification testing checks the **design**, in-line and unit tests check the **code**, integration and human interaction testing check how the parts, and the people, **work together**, and final and acceptance testing check the **finished product**. This is the picture of Lecture 1, Slide 45, where security activities are attached to the test plans and to the tests and their results, and of the risk-based security testing of Lecture 15, Slides 40-41, which should start at the unit level and go on until the end.
- In the list, final testing comes before acceptance testing, the order in which they happen; the slides then present human interaction (Slide 10) before integration (Slide 11), and acceptance (Slide 12) before final testing (Slide 13).
- What all of them share, from the security point of view, is the need to test what the system must **not** do, which normal testing tends to forget (Lecture 1, Slide 32; Lecture 6, Slide 23): the negative test cases of Lecture 25, Slides 7-9.

## Scenario and specification testing (pages 3-5)

### Slide 3 · Scenario Testing

> - Used to ensure that requirements capture is complete and consistent
> - Validation effort
> - Example: Abuse and Misuse cases (UML)
>   - If I were a hacker, what would I try?
>     - Identify trust relationships and attack them
>     - Which resources are open to me? How can they be abused?
>     - Are there insecure defaults or things that could easily be misconfigured or badly coded?

**Expansion.** **Scenario testing** walks through concrete stories of how the system will be used (the use cases) and checks them against the requirements: is every step covered by some requirement (*complete*), and do the requirements never contradict each other (*consistent*)? It is a **validation** effort in Barry Boehm's sense: validation asks "are we building the right product?", verification "are we building the product right?". No code is needed, so it can be done as soon as the requirements exist, when mistakes are cheapest to fix.

- For security the scenarios are written from the attacker's side. **Misuse cases** (Sindre and Opdahl, from 2000) extend UML use-case diagrams with a *misuser* and the actions the misuser wants to perform, drawn in black, with "threatens" and "mitigates" links to the normal use cases; **abuse cases** (McDermott and Fox, 1999) are the same idea, and they are the "anti-requirements" of Lecture 15, Slides 42-44.
- The three questions are a checklist for thinking like an attacker:
  - *Trust relationships*: who trusts whom, and on what basis? A web application trusts its database, a server trusts the checks done in the client's JavaScript, a service trusts every machine of the internal network. The attacker goes after the trusted party, or pretends to be it.
  - *Open resources*: everything an outsider can reach (network ports, upload forms, APIs, files the program reads, environment variables) is attack surface (Lecture 10, Slides 28-30).
  - *Insecure defaults and easy misconfiguration*: default passwords, debug modes left on, permissive access rights (the Windows XP services of Lecture 23, Slides 9-10). "Security Misconfiguration" is a category of its own in the OWASP Top 10.

### Slide 4 · Question

> - Scenario testing requires from the tester:
>   - a) A solid understanding of the programming language
>   - b) An imagination and inventiveness for possible risks
>   - c) Experience being a cracker and "owning" hosts

**Expansion.** The slide does not give the answer; the expected one is **b)**. Scenario testing works on requirements and use cases, before or apart from the code, so knowing the programming language (a) is the skill of the code-level tests (in-line and unit testing, Slides 6-9). What it needs is the ability to imagine what could go wrong and what an attacker would try, the question "If I were a hacker, what would I try?" of Slide 3. Having actually broken into machines (c, "owning" a host is cracker slang for taking full control of it) may help, but it is not required, and attacking systems without authorisation is a crime: thinking like an attacker is the skill, not being one.

### Slide 5 · Specification Testing

> - Prove the completeness and correctness of the specification
>   - Formal proof
>   - Symbolic execution
> - This is usually done only for high-assurance efforts
> - Many networking protocols lacked specification testing for security and were riddled with vulnerabilities
>   - Making your own (secure) communication protocols is not trivial!

**Expansion.** **Specification testing** tests the design rather than the code: the specification is written in a precise, usually formal, language, and one proves that it is *complete* (it says what happens in every case) and *correct* (every behaviour it allows satisfies the security requirements).

- *Formal proof*: a theorem prover (Coq, Isabelle) or a model checker explores the specification and either proves the property or produces a counterexample. For security protocols there are dedicated tools such as ProVerif and Tamarin, which model an attacker who controls the network.
- *Symbolic execution*: the specification (or a model of it) is executed on symbolic instead of concrete values, so that one run covers a whole class of inputs (Lecture 7; Lecture 25, Slides 20-23).
- *High assurance only*: the effort is large, so it is spent where failures are unacceptable: the highest Common Criteria levels require a formally verified design, and there are fully verified systems such as the seL4 microkernel.
- *Protocols*: the classic example is the Needham-Schroeder public-key protocol (1978), which was believed secure for 17 years until Gavin Lowe found a man-in-the-middle attack in 1995, with a model checker. Even a proof is only as good as its model: the WPA2 four-way handshake had a proof of security, but the KRACK attack (2017) broke it by reinstalling an already used key, a step the model did not consider. TLS 1.3, instead, was analysed formally while it was being designed. Hence the last line: do not design your own security protocols, as you should not write your own cryptography; use standard, analysed ones.

## In-line and unit testing (pages 6-9)

### Slide 6 · In-line Testing

> - Execution testing
>   - e.g., ASSERT
> - Verify that the internal state of the software is:
>   - allowed (by the security policies)
>   - expected
>   - self-consistent
> - Verify invariants and rules
>   - "Manual" model checking

**Expansion.** **In-line testing** puts the tests inside the program: checks that run during execution and stop it as soon as its state is wrong. The basic tool is the assertion (\`assert\` in C, Java and Python), together with its richer forms: preconditions, postconditions and class invariants (design by contract, the annotations of Lecture 25, Slide 5).

- The three kinds of state to check:
  - *allowed by the security policies*: for instance, before a privileged operation, that the current user has been authenticated and authorised;
  - *expected*: what the programmer assumes at that point, for instance an index within the bounds of the buffer before a copy, \`assert(len <= sizeof(buf));\`, or a non-null pointer;
  - *self-consistent*: data structures that agree with themselves, for instance a length field equal to the real length of the data, or a balance equal to the sum of the transactions.
- *Invariants and rules*: properties that must hold in every state, such as "the session is in one of the states of the protocol" or "no account has a negative balance".
- *"Manual" model checking*: a model checker verifies automatically that a property holds in **every** reachable state of a model. Assertions check the same kind of property, but only in the states that the tests actually reach, and only where the programmer has thought of putting them: model checking done by hand and partially. The disadvantages follow on the next slide.

### Slide 7 · Disadvantages of Inline Testing

> - Usually turned off in deployed applications (e.g., Java)
>   - Verifying invariants can incur significant overhead
>   - Errors may not be user-friendly
>   - Data integrity could be compromised
> - Need to cover as much code as possible
>   - *"No run == no bug"* (D. Engler)
>   - Manual placement of ASSERTs and tests may miss violations
> - Some rules and assumptions difficult to test
> - Will not help if execution is transferred successfully to malicious code

**Expansion.** Four limits of in-line testing.

- **Turned off in production.** Java assertions are disabled unless the program is started with \`java -ea\`; in C, \`assert\` disappears when the program is compiled with \`-DNDEBUG\`, as release builds usually are; Python drops them with \`-O\`. The reasons are the three on the slide: checking invariants costs time; a failed assertion stops the program with a message meant for the developer, not for the user; and stopping in the middle of an operation can leave files or databases half-updated. The practical rule for security: **never use assertions for security checks** (input validation, authorisation), because in the deployed program they are not there. Static analysers warn about this (for instance Bandit's "assert used" check for Python).
- **Only executed code is checked.** An assertion on a path that no test runs never fires: "No run == no bug", in the words of Dawson Engler (Stanford, co-founder of Coverity), a pioneer of static bug finding, which checks all paths without running them (Lecture 7, Slides 14-20). The tests must cover as much code as possible (Lecture 25, Slide 3), and assertions placed by hand may simply be missing where the violation happens.
- **Some properties cannot be asserted.** An assertion looks at one state of one run. Properties such as non-interference (Lecture 20), which compares two runs, or the absence of timing side channels, or "no other code ever reads this key", cannot be written as a check on the current state.
- **Useless once the attacker has control.** If a buffer overflow lets the attacker run injected code or a chain of existing code (Lecture 3; Lecture 8), the assertions of the program are simply not executed: they protect the program's own logic, not the machine.

### Slide 8 · Question

> - Inline testing is useful for security because it:
>   - a) Allows the verification of invariants
>   - b) Is usually turned off in the final product
>   - c) Happens earlier than other forms of testing
> - Comment: c) is indirectly true in the sense that it is better to catch bugs early. However the primary reason is a).

**Expansion.** The answer is on the slide: **a)**. Invariants are exactly the security properties of the internal state (Slide 6), and in-line checks verify them on every run. b) is a disadvantage, not a benefit (Slide 7). c) is the general argument for early testing: a bug found during development costs much less than one found in production, and in-line checks run from the very first executions; but the same holds for unit testing, so it is not what makes in-line testing specifically useful.

### Slide 9 · Unit Testing

> - Local testing of functions, etc...
> - Good time to test against buffer overflows and other low-level coding mistakes

**Expansion.** A **unit test** exercises a single function or class in isolation. The tester knows its interface and its limits, so this is the natural place to try the **boundary values** where low-level mistakes hide: empty strings, the maximum length and one more, zero and negative sizes, \`NULL\` pointers, the largest integers (Lecture 3 for buffer overflows).

- For a function that copies into a 16-byte buffer, tests with 15, 16 and 17 bytes check the off-by-one cases; compiled with AddressSanitizer (Lecture 8, Slide 14), the test fails at the exact byte that overflows instead of corrupting memory silently.
- Unit tests are also where modern fuzzing starts: a libFuzzer or AFL++ *fuzz target* is a unit test that receives random bytes instead of fixed values, and property-based testing (QuickCheck, Hypothesis, and Echidna for smart contracts) generates the inputs of a unit test from a property.
- Lecture 15, Slide 41: security testing should start at the feature or unit level, not only at the end.

## Human interaction, integration and acceptance testing (pages 10-12)

### Slide 10 · Human Interaction Testing

> - Does the UI lead users to make the correct security decisions?
> - Does the UI properly and effectively convey security information to the user?
> - Are error messages informative and pertinent?
>   - Click-through syndrome
> - Resilience to User Interface Abuse
>   - Phishing, social engineering
>   - Colored text so human-readable message is different from machine interpretation
>   - Obscured links, file names

**Expansion.** Users are part of the system, and a mechanism they cannot use correctly does not protect anything. The classic study is "Why Johnny Can't Encrypt" (Whitten and Tygar, 1999): with PGP 5.0, most test users could not encrypt an email correctly within 90 minutes, and some sent the secret in clear while believing it was protected.

- **Security decisions and information.** The interface must make the secure choice the easy one and show security state in a way users understand: the permission prompts of Lecture 23, Slide 7 are an example of such decisions.
- **Click-through syndrome.** Warnings that appear too often, or that users do not understand, train them to click "OK" or "Continue" without reading (habituation). In a 2013 study of millions of real browser warnings (Akhawe and Felt, "Alice in Warningland"), users clicked through about a third of Firefox's TLS certificate warnings and about 70% of Chrome's. Error messages must also be *pertinent*: they should tell the user what to do, without giving an attacker useful details such as stack traces, or "unknown user" as opposed to "wrong password", which reveals which accounts exist.
- **User interface abuse.** Attacks that exploit the difference between what the human sees and what the machine does:
  - *Phishing and social engineering*: pages that copy the look of a bank, look-alike domain names, including internationalised names in which a Cyrillic "а" looks like a Latin "a".
  - *Colored text*: text in the color of the background is invisible to the human but read by the program (hidden words to get past spam filters, and today hidden instructions in web pages meant for AI assistants); conversely, a message can look harmless to the human while the program acts on something else.
  - *Obscured links and file names*: a link whose text shows one address while it points to another; \`invoice.pdf.exe\` shown as \`invoice.pdf\` when Windows hides known extensions; the invisible Unicode right-to-left override character (U+202E), which reverses the text after it: \`photo\`, the override and \`gnp.exe\` are displayed as \`photoexe.png\`.

### Slide 11 · Integration Testing

> - Interfaces, linking & loading
> - Test for discrepancies in assumptions and security models
>   - who was supposed to do authentication and access control?
> - Security testing
>   - Ensure that all operations that should be denied, are denied
>   - Verify that partial accesses can only access what they should

**Expansion.** **Integration testing** puts the components together and tests their interfaces. Many security flaws live exactly there, because each component was written under assumptions about the others.

- *Discrepancies in assumptions*: the back end assumes the front end has validated the input and authenticated the user, the front end assumes the back end checks again, and in the end nobody does. An attacker simply calls the back end directly, bypassing the JavaScript checks of the web page; the same happens with internal services that accept any request coming from the internal network.
- *Linking and loading*: the program may load a different library than the one it was tested with (DLL search-order hijacking on Windows, \`LD_PRELOAD\` and \`LD_LIBRARY_PATH\` on Linux), or a different version of a dependency.
- *Operations that should be denied*: negative test cases (Lecture 25, Slides 7-9) for every protected operation, with every kind of user.
- *Partial accesses*: a user with read-only rights must not be able to write; a user who may see object 17 must not see object 18 just by changing the number in the URL (insecure direct object reference). Broken access control is first in the OWASP Top 10 of 2021.

### Slide 12 · Acceptance Testing

> - Customer validation step (ET - external test in beta)
> - Should include tests for likely threats
>   - Also, flaw-hypothesis testing
>     - Make hypotheses as to where flaws are likely and try to expose them
>   - Customer may not possess necessary skills!
>     - Customer trusts reviewer
>       - Reviewer responsibility to find flaws
>       - Is the reviewer hamstrung by an "obligation" to be nice to the vendor providing the software for review?
>     - Supposedly well-intentioned researchers or hackers might do so "for the public's sake"

**Expansion.** In **acceptance testing** the customer checks that the delivered system does what was agreed, often first with an external test in a beta version. For security this should include tests against the threats that are likely for that system.

- **Flaw-hypothesis testing** is the classic penetration-testing method, developed in the 1970s at the System Development Corporation (Linde, 1975): study the system, make hypotheses about where flaws are likely (complex interfaces, places where the design is unclear, past problems), test each hypothesis, generalise the flaws found to look for similar ones, and finally remove them.
- The customer usually lacks the skills, so the work goes to a **reviewer** the customer trusts: a penetration-testing firm or a certification laboratory (Common Criteria). The question on the slide is about the conflict of interest: when the vendor pays for, or controls access to, the review, the reviewer may be tempted to soften the findings, as with financial auditors paid by the companies they audit.
- The last point is about independent researchers (and hackers) who test software without being asked, "for the public's sake". Their findings are valuable, but whether and how to publish them is debated: coordinated disclosure (the vendor gets time to fix before publication), full disclosure, and the bug bounty programmes that pay for reports. Lecture 1, Slides 23-24 shows that vulnerabilities also have a market price.

## Final testing (pages 13-15)

### Slide 13 · Final Testing

> - Test cases run against entire project
> - Fault injection
>   - Random input
>     - What happens if input is nonsense?
>       - Denial of service (crashes), etc...
>         - indicate possible compromises (buffer overflows)
>     - Bug isolation can be difficult
>       - Binary search:
>         - Bug is in X sequence of inputs, but not in first half nor second half
>         - Depends on internal state of project
>         - State of system unknown
>   - Grammar-generated input

**Expansion.** **Final testing** runs the test cases against the whole system. **Fault injection** deliberately creates abnormal conditions to see how the system reacts: invalid input, but also failing system calls, a full disk, a broken network connection.

- **Random input** is fuzzing (Lecture 6, Slides 25-28; Lecture 25). A crash on nonsense input is at least a denial of service, and often the visible sign of memory corruption: a buffer overflow that today only crashes the program may be exploitable with an input built on purpose.
- **Bug isolation.** When the program crashes after a long sequence of random inputs, one wants the few inputs that matter. The obvious idea is binary search: replay the first half of the sequence, then the second half. But the bug may need inputs from both halves, one to bring the program into a special state and one to trigger the crash, and then neither half fails alone; and the internal state reached by the inputs is not visible from the outside. *Delta debugging* (Zeller and Hildebrandt, 2002) generalises binary search to such cases and finds a minimal failing input automatically; fuzzers ship minimisers (afl-tmin, libFuzzer's \`-minimize_crash\`), and property-based tools *shrink* their counterexamples (Echidna shrinks the failing sequence of transactions).
- **Grammar-generated input** follows a description of the input format, so that the inputs are well-formed enough to get past the parser and reach the deeper code: the generation-based fuzzers of Lecture 25, Slides 17-18.

### Slide 14 · Question (and Sample Answers)

> - Describe limitations of using random input for final (security) testing.
>   - Not all execution paths are tested
>   - Pseudo-random input is not completely random
>   - It may be difficult to identify and locate the bug, because random input long before a crash may have produced a special internal state of the software

**Expansion.** The three sample answers, explained.

- **Not all paths are tested.** Random input rarely satisfies narrow conditions: a branch \`if (x == 12345)\` on a 32-bit integer is taken by one random value in about four billion, and inputs with checksums or a strict format are rejected by the first checks (Lecture 6, Slide 28). Random testing therefore covers the shallow paths well and the deep ones badly; Lecture 25 shows the answers: coverage feedback (Slides 28-29) and symbolic execution (Slides 20-26).
- **Pseudo-random is not random.** The inputs come from a deterministic generator: the distribution of values may be uneven or correlated, and the same seed always gives the same inputs, so different runs with the same seed explore nothing new (the same property is useful to reproduce a failure).
- **Hard to locate the bug.** The crash may be caused by a state built up by inputs given long before it, so the last input is not the culprit and the whole history must be replayed: this is the bug isolation problem of Slide 13.

### Slide 15 · Question

> - In black box testing, the tester has no knowledge of the internal workings of the compiled, final artifact. Which kind of testing CAN'T you do in black box testing?
>   - a) Final testing
>   - b) Acceptance testing
>   - c) Inline testing

**Expansion.** The slide does not give the answer; it is **c)**. In-line testing (Slide 6) means writing assertions and checks *inside* the code, so it needs the source and knowledge of the internal state: it is white-box by definition. Final testing (Slide 13) and acceptance testing (Slide 12) treat the finished system as a whole and look only at its inputs and outputs, so they can be done, and often are done, as black-box tests: random input against the compiled program is exactly what black-box fuzzing does (Lecture 25, Slide 13).
`;export{e as default};