var e=`Lecture 25 is about **fuzzing** ("fuzzy testing" in the title): generating large numbers of test inputs automatically and watching for failures, mostly crashes. It starts from what every test needs, a **test suite** and a **test oracle**, from **code coverage** as the measure of a test suite (and its perverse effect on defensive code), and from annotations used as an oracle for free, which is how Echidna works. Security testing must also look for unwanted behaviour, hence **negative test cases**, motivated by Apple's "goto fail" bug. Then fuzzing proper: Miller's original experiment, the values worth trying, the pros and cons of black-box fuzzing and fuzzing of web applications; and the **smarter fuzzers**: **mutation-based**, **generation-based** (motivated by real vulnerabilities in file-format parsers), **whitebox fuzzing** with symbolic execution and SMT solvers (Microsoft's SAGE, with a worked example) and **evolutionary**, coverage-guided fuzzing (afl). It continues Lecture 6 (Slides 22-31), which introduced fuzzing among the tools, and Lecture 24, where random input appeared as fault injection in final testing. The slide deck has 30 pages.

## Test suites, oracles and coverage (pages 1-5)

### Slide 1 · Title slide

> **Security in Software Applications**
>
> Fuzzy Testing

### Slide 2 · Test suites and Oracles

> To test a system we need
>
> - A test suite, i.e., a collection of data
> - A test oracle which determines whether the test is passed or an error is revealed.
>
> Defining test suites and oracles can be a lot of work
>
> - In the worst case, a test oracle is a long list of specification cases specifying -for each case- exactly what should happen
> - In the best case, a test oracle only checks if the application crashes
>
> NOTE: Crashes are good (for testing)

**Expansion.** A test has two halves: the **inputs** (the test suite) and the **oracle**, the judge that says whether the output is right. Choosing inputs can be automated; the oracle is usually the hard part (the "oracle problem").

- *Worst case*: a full specification of the expected result for every input, written and maintained by hand.
- *Best (cheapest) case*: an **implicit oracle** that needs no knowledge of the program: did it crash, hang or trip a sanitizer? Fuzzing is built on it (Lecture 6, Slides 25 and 27): since checking the outcome costs nothing, millions of inputs can be tried.
- Between the two: **assertions and annotations** that state properties of the program (Slide 5), and **differential oracles**, which run the same input through several implementations and report any disagreement (the Frankencerts of Slide 9).
- *Crashes are good for testing*: a crash is an unambiguous, automatically detectable sign that something is wrong, and it happens during testing instead of in production. A silent memory corruption is much worse, because nobody notices it until it is exploited; this is why sanitizers such as AddressSanitizer turn silent errors into crashes (Lecture 8, Slide 14).

### Slide 3 · Code coverage

> Code coverage criteria are used to measure how good a test suite is and they include
>
> - *Statement coverage*: Which (%) program statements have been executed by at least one test?
> - *Branch coverage*: Which (%) program branch options have been executed by at least one test?
>
> The fragment

\`\`\`c
void f (int x,y) { if (x>0) {y++};   y-- ; }
\`\`\`

> needs 1 test case for statement coverage and 2 for branch coverage

**Code analysis.**

- *Statement coverage.* One test with \`x > 0\`, say \`x = 1\`, executes every statement: the test, \`y++\` and \`y--\`.
- *Branch coverage.* The \`if\` has two outcomes, true and false, and each must be taken by some test: \`x = 1\` and \`x = 0\`. With only \`x = 1\` the case where \`y++\` is skipped is never run.
- *Stronger criteria* exist: condition coverage, MC/DC (required for the most critical avionics software) and path coverage, which counts every combination of branches and grows exponentially.
- *What coverage does not say.* Coverage measures what was **executed**, not what was **checked**: a test suite with 100% coverage and no oracle finds nothing. Low coverage is a clear warning (the dead code of the goto fail bug, Slide 9, was never executed); high coverage is necessary but not sufficient.
- *Slips.* \`int x,y\` is not a valid parameter list in C or Java (each parameter needs its own type: \`int x, int y\`), and the \`;\` after \`{y++}\` is an empty statement, harmless.

### Slide 4 · Perverse effect of coverage criteria

> - High coverage criteria may discourage defensive programming

\`\`\`java
void m(File f){
  if <security_check_fails> {
           log (...);
           throw (SecurityException);}
try{ <the main part of the method> }
catch (SomeException) {
         log(...);
         <some corrective action>;
         throw (SecurityException); }
}
\`\`\`

> If the green defensive code is difficult to trigger in tests, it may be tempting (or required) to remove this code to improve test coverage …

**Code analysis.** On the slide the security check with its logging and exception, and the whole \`catch\` block, are in green: they are the "green defensive code". The method header, the \`try\` with the main part and the closing brace are in black.

- *What it does.* A Java-like sketch: the method first checks a security condition and refuses to continue if it fails; then it runs its main part, and if that raises an exception it logs it, takes some corrective action and turns it into a \`SecurityException\`.
- *The problem.* Defensive code handles situations that should never happen in a normal run, so ordinary tests do not reach it, and it shows up as uncovered lines. If the project (or a standard) demands, say, 90% branch coverage, the easiest way to reach the target is to delete exactly the code that protects the program. Coverage has become a goal instead of a measure (Goodhart's law: "when a measure becomes a target, it ceases to be a good measure").
- *Fix.* Do not remove the code; test it. Negative test cases (Slide 7) and fault injection (Lecture 24, Slide 13) make the security check fail and make the main part throw \`SomeException\`, for instance with a mock object; where that is really impossible, exclude the lines from the metric explicitly, with a justification.

### Slide 5 · Annotation as Oracle

> Annotations in the code, e.g.
>
> - of C/C++ code in SAL for PREfast
> - of Java code in JML for ESC/2 or OpenJML
>
> can be used as test oracle by performing runtime assertion checking
>
> - Annotations provide a test oracle for free !!
>
>   *You can test by inputting random data and see if the annotations are violated*
>
> Echidna - The Ethereum Smart Contract Fuzzer works in this way!
>
> https://github.com/crytic/echidna
>
> - Runtime checking of information flow properties (e.g., SPARTA policies for Android) requires “heavy” instrumentation of the code in order to trace the origin of data *within* the running application, so called dynamic taint tracking

**Expansion.** Annotations state what the code is supposed to do, and they were written for static checkers; the slide's point is that they can also be checked **at run time**, and then they are an oracle that costs nothing extra.

- **SAL** (Microsoft's Source-code Annotation Language) describes buffers and pointers in C/C++ signatures, for instance that a parameter points to a buffer of \`n\` elements; **PREfast** (the \`/analyze\` option of the Microsoft compiler) checks them statically (Lecture 3, Slide 50; Lecture 5, Slide 28).
- **JML** (the Java Modeling Language, Lecture 21, Slide 21) writes preconditions, postconditions and invariants as special comments (\`//@ requires\`, \`//@ ensures\`, \`//@ invariant\`). ESC/Java2 (the "ESC/2" of the slide) and OpenJML check them statically; OpenJML can also compile them into run-time checks.
- **Runtime assertion checking** turns each annotation into a check executed during the run. Feeding the program random data then tests the program against its own specification: any input that violates an annotation is a bug report, with no expected outputs written by hand. This is the idea of property-based testing (QuickCheck, Hypothesis), and of the in-line testing of Lecture 24, Slide 6, made automatic.
- **Echidna** (Trail of Bits, whose GitHub organisation is \`crytic\`) does exactly this for Solidity smart contracts: the properties are functions whose names start with \`echidna_\` and that must always return \`true\`, or \`assert\` statements in the contract; Echidna generates random sequences of transactions, guided by coverage, and when a property fails it reports the sequence, shrunk to a minimal one. On the Ethereum side see Lecture 16, Slide 28.
- **Information flow** (Lecture 20) is harder: a property such as "data from the contacts never reaches the network" is not a check on one value at one point, so checking it at run time requires **dynamic taint tracking**: every value carries a label recording where it came from, and the labels are propagated by every operation, which is the "heavy" instrumentation of the slide (TaintDroid did this for Android apps in 2010). SPARTA, from the University of Washington, expresses such flow policies for Android apps and checks them statically with a type system, the approach of Lecture 20.

## Security testing and negative test cases (pages 6-9)

### Slide 6 · Security testing is difficult

> Normal testing looks at correct - wanted behavior for sensible inputs and some inputs on borderline conditions
>
> Security testing also needs to look for wrong - unwanted behavior for really strange input
>
> Normal use of the system is more likely to reveal functional problems than security problems
>
> - users complain about functional problems
> - hackers never complain about security problems

**Expansion.** Two differences between normal and security testing.

- **What to look for.** Normal testing checks the *wanted* behaviour, which is listed in the requirements, on *sensible* inputs plus a few borderline ones. Security testing must also look for *unwanted* behaviour, which nobody lists because it is everything the system should not do (Lecture 1, Slide 32), and on *really strange* inputs that no normal user would produce. Herbert Thompson's well-known picture shows two overlapping circles, the intended behaviour and the behaviour actually implemented: ordinary bugs are intended behaviour that is missing, while many security flaws are behaviour that is implemented without being intended, side effects that nobody asked for.
- **Who finds the bugs.** Functional bugs surface by themselves: users run into them and complain. Security bugs are exercised only by the people who look for them, and attackers have every reason to keep quiet: they exploit them, or sell them (Lecture 1, Slides 23-24). So the absence of security complaints says nothing, and security testing must go looking on purpose: negative tests (next slide), fuzzing, penetration testing.

### Slide 7 · Negative test cases

> Thinking about abuse cases is a useful way to come up with security tests
>
> - What would an attacker try to do?
> - Where could the implementation slip up?
>
> This gives rise to negative test cases: Tests which are *supposed* to fail

**Expansion.** A **negative test case** checks that something forbidden is refused: the test passes when the operation fails, in the right way.

- Examples: a login with a wrong password must be rejected; user A must not be able to read user B's data; a TLS client must reject an expired, revoked or self-signed certificate, or a certificate for another host; a malformed message must produce an error, not be accepted. Lecture 6, Slide 23 lists the same "should not happen" tests.
- The abuse cases (Lecture 15, Slides 42-44; Lecture 24, Slide 3) give the list: for each thing an attacker would try, a test that checks it is stopped. The second question, "where could the implementation slip up?", points to the code itself: every check in the code deserves a test that makes it fail.
- Without negative tests, a check that does nothing at all passes every positive test, which is exactly what happened with the next slide's bug.

### Slide 8 · iOS goto fail SSL bug

> SSLVerifySignedServerKeyExchange function contained:

\`\`\`c
…
if ((err = SSLHashSHA1.update(&hashCtx, &clientRandom)) != 0)
       goto fail;
if ((err = SSLHashSHA1.update(&hashCtx, &serverRandom)) != 0)
       goto fail;
if ((err = SSLHashSHA1.update(&hashCtx, &signedParams)) != 0)
       goto fail;
       goto fail;
if ((err = SSLHashSHA1.final(&hashCtx, &hashOut)) != 0)
       goto fail;
err = sslRawVerify(...);
… other checks …
fail:
    … buffer frees (cleanups) …
    return err
\`\`\`

**Code analysis.** On the slide, \`… other checks …\` and \`… buffer frees (cleanups) …\` are in italics: they stand for code that is not shown.

- *What it does.* This is Apple's TLS implementation (SecureTransport), used by iOS and OS X. In a TLS handshake with an ephemeral Diffie-Hellman key exchange, the server signs its key-exchange parameters, and the client must verify that signature: it hashes the client random, the server random and the signed parameters, then checks the server's signature on the hash with \`sslRawVerify\`. Every step stores an error code in \`err\`; on an error, \`goto fail\` jumps to the cleanup, which returns \`err\` (0 means success).
- *The vulnerability.* The second \`goto fail;\` after the third \`if\` is not controlled by any \`if\`: without braces, only the first \`goto fail;\` belongs to the \`if\`, and the indentation hides it. The second one is always executed. At that point \`err\` is 0, because the last hash update succeeded, so the function jumps to \`fail\` and returns success **without ever calling \`sslRawVerify\`**: the signature is never checked.
- *Exploit.* A man in the middle (for instance on a public Wi-Fi network) sends the real server's certificate, which is valid, but signs the key exchange with a key of their own. The client accepts, and the attacker can read and modify the "secure" connection, for every app that used the system's TLS. The bug is CVE-2014-1266, fixed in February 2014 (iOS 7.0.6 and OS X 10.9.2).
- *Why the tests missed it.* Every positive test passes: a correct server with a correct signature is accepted, as it should be. Only a negative test, a server key exchange with a **wrong** signature that must be rejected, reveals the bug (Slide 9).
- *Fix.* Delete the duplicated line. Defences against this class of mistake: braces around every \`if\` body (a rule of the CERT C coding standard), compiler warnings for unreachable code (Clang's \`-Wunreachable-code\`) and for misleading indentation (GCC's \`-Wmisleading-indentation\`, part of \`-Wall\` since GCC 6, which reports exactly this pattern), coverage measurement (the line with \`sslRawVerify\` was never executed) and code review.

### Slide 9 · Negative test cases

> - David Wheeler's 'The Apple gotofail vulnerability: lessons learned' gives a good discussion of this bug and of ways to prevent it, incl. the need for negative test cases
>
>   http://www.dwheeler.com/essays/apple-goto-fail.html
>
> The FrankenCert test suite provides (broken) certificate chains to test for flaws in the program logic for handling certificate flaws.
>
> *[Brubaker et al, Using Frankencerts for Automated Adversarial Testing of Certificate Validation in SSL/TLS Implementations, Oakland 2014]*
>
> - Note that compiler warnings about dead code (aka unreachable code) could (should?) also have spotted this bug.
> - Code coverage requirements on the test suite would also have helped.

**Expansion.** How the goto fail bug could have been caught.

- **Wheeler's essay** (David A. Wheeler, the author of the deck of Lecture 6 and of Flawfinder) goes through the countermeasures one by one: negative testing, coverage measurement, compiler warnings, static analysis, coding style with braces, review. None is enough alone; any of them would probably have caught this bug.
- **Frankencerts** (Brubaker and others, IEEE Symposium on Security and Privacy, called "Oakland" after its original venue, 2014): millions of certificates built by randomly recombining parts (extensions, constraints, dates, names) of real certificates, so that they are syntactically valid but semantically odd. Each one is given to many TLS implementations, and the oracle is **differential**: when the implementations disagree on whether to accept a certificate, at least one of them is wrong. The method found serious validation bugs in several libraries. It is fuzzing, with negative test cases generated automatically.
- **Dead code**: all the code after the duplicated \`goto fail;\` up to the label is unreachable, which a compiler can detect; the warning existed but was not enabled by default.
- **Coverage**: a coverage report would have shown that \`sslRawVerify\` and the checks after it were never executed by any test, which is a red flag for code that does the most important check of the function.

## Fuzzing (pages 10-14)

### Slide 10 · Fuzz testing

> Fuzzing a.k.a fuzz testing proposed by B.Miller at Wisconsin in 1988
>
> - People assumed that utility programs could correctly process any input values and these programs were available to all
> - Found that they could crash 25-33 % of UNIX utility programs
> - Run lots of programs with random input, identify the crashes and correlate the input that caused the crashes.
> - *Major problems*: not checking returns, array indices, …

**Expansion.** The story of Barton Miller's 1988 class project at the University of Wisconsin is told in Lecture 6, Slide 26. The results were published in 1990 ("An Empirical Study of the Reliability of UNIX Utilities"): random streams of characters crashed or hung between a quarter and a third of the standard utilities of every UNIX version tried. The study has been repeated several times since (on X Window applications, Windows, macOS, and again on Linux in 2020), and each time it still found crashes.

- *"Available to all"*: the utilities are run by everybody, on data that often comes from elsewhere (files, network, other programs), and some run with privileges (setuid programs, Lecture 11). A crash on random input is a robustness problem, and the same flaw with a crafted input is often a security problem.
- *The causes*: unchecked return values (a failed \`malloc\` or \`read\` used as if it had succeeded), array indices out of bounds (buffer overflows, Lecture 3), and also dangerous functions such as \`gets\`, null pointers and signed characters used as indices. These are the classic C mistakes of the first lectures, found by the dumbest possible tester.

### Slide 11 · Fuzzing

> it is a very effective security testing technique, largely automated
>
> Basic idea: generate (semi-)automatically random input to see if the application crashes
>
> The original form of fuzzing generated very long input to see if the system crashes with segmentation fault
>
> - What kind of bug would this signal?
>   - Buffer overflow problem
> - Why a very long input?
>   - To make it likely that buffer overruns cross segmentation boundaries

**Expansion.** A **segmentation fault** is the signal the OS sends to a process that touches memory it may not use: an address that is not mapped, or a page without the needed permission. A small buffer overflow usually does not cause one: it silently overwrites the neighbouring variables, saved registers or heap metadata, inside memory that belongs to the process, and the program goes on with corrupted data (Lecture 3). A **very long** input overflows far enough to run off the end of the mapped region, or to overwrite a return address or a pointer with garbage that is then used, and the crash makes the overflow visible. Today the compiler can do better: with AddressSanitizer an overflow of a single byte stops the program at once (Lecture 8, Slide 14), so short inputs are enough to reveal it.

### Slide 12 · Simple fuzzing

> What input would you use for fuzzing ?
>
> - Very long strings
> - Empty string
> - Max or min values of integers
> - Zero or negative integer values
> - Depending on what you are fuzzing, consider special values, characters or keywords likely to trigger bugs
>   - Null values, newline, end-of-file characters
>   - Format string characters
>   - Semicolons, slashes, backslashes, quotes
>   - Application specific keywords such as halt, DROP TABLES…

**Expansion.** Each value is aimed at a class of bugs seen in the course.

| Input | Typical bug it triggers |
| --- | --- |
| very long strings | buffer overflows (Lecture 3) |
| empty string | off-by-one errors, missing checks for length 0, code that assumes at least one character |
| maximum and minimum integers | integer overflows in size computations (\`n + 1\`, \`n * sizeof(x)\`), negation of the minimum value |
| zero and negative values | division by zero, negative sizes converted to huge unsigned numbers |
| NUL bytes | C strings cut short: a check sees \`file.php\` while the full name is \`file.php\\0.jpg\` |
| newlines, end-of-file | forged lines in log files and HTTP headers; parsers that stop early |
| format string characters (\`%s\`, \`%x\`, \`%n\`) | format string vulnerabilities (Lecture 4) |
| semicolons, slashes, backslashes, quotes | command injection, path traversal with \`../\`, SQL injection and cross-site scripting (Lectures 5 and 9) |
| application keywords | commands such as \`halt\` or \`DROP TABLE\` (the SQL statement; "TABLES" on the slide) that reveal an injection when they are executed |

Lists like this are the **dictionaries** that real fuzzers take as input (afl's \`-x\` option), and the "interesting values" that afl tries by itself (Slide 29).

### Slide 13 · Pro and Cons of (black box) fuzzing

> Pros
>
> - Little effort
>   - Test cases generated automatically as oracle simply looks for crashes
>   - Simple fuzzing of C/C++ code binary gives a good idea of robustness of code
>
> Cons
>
> - Will not find all the bugs
> - Crashes not easy to analyze, but it is a clear true positive that something is wrong
> - For programs with complex input, more work needed for good code coverage
>
> Hence lots of work on ‘smarter’ fuzzers

**Expansion.** *Black-box* fuzzing knows nothing about the code: it only sends input and watches.

- **Pros.** It is cheap to set up, needs neither the source code nor a specification, and every crash it finds is a **true positive** in the vocabulary of Lecture 6, Slide 4: unlike a static analyser, it never reports a problem that is not there.
- **Cons.**
  - It gives no guarantee: what it does not reach, it does not test (Lecture 24, Slide 14).
  - A crash shows *that* something is wrong, not *what*. Thousands of crashing inputs must be **triaged**: grouped by the place where they crash (the stack trace) to find the distinct bugs, minimised (Lecture 24, Slide 13), and assessed for exploitability.
  - Inputs with structure (checksums, compressed data, length fields, protocols with several steps) are mostly rejected by the first checks, so the deep code is never reached (Lecture 6, Slide 28).

The rest of the lecture is about the "smarter" fuzzers that address the last point.

### Slide 14 · Fuzzing web apps

> Could a fuzzer detect SQL injections or XSS vulnerabilities?
>
> - For SQL injections monitor database for error messages
> - For XSS see if the website echoes HTML tags in user input
>
> - There are various tools to fuzz web applications: Spike proxy, HP Webinspect, AppScan, WebScarab, Wapiti, …
> - Some fuzzers crawl a website gathering traffic themselves, other fuzzers modify traffic generated by other means
>
> Can we expect false positives/negatives ?
>
> - False negatives due to test cases not hitting the vulnerability
> - False positives and negatives due to incorrect test oracles
>   - For SQL injection not recognizing some sql database errors (false neg)
>   - For XSS signaling quoted echoed responses as XSS (false pos)

**Expansion.** For web applications a crash is not the interesting failure, so the oracle must recognise the vulnerability from the response.

- **SQL injection**: inject quotes and SQL fragments (Lecture 9) and look for database error messages in the page, such as MySQL's "You have an error in your SQL syntax". *Blind* SQL injection shows no error at all (Lecture 10, Slides 42-43), and an oracle that only looks for known messages misses it, as it misses the messages of databases it does not know: false negatives.
- **Cross-site scripting**: inject a harmless tag or script and check whether it comes back **unescaped** in the page. If it comes back encoded (\`&lt;script&gt;\`) or as a quoted value in a context where it cannot run, the input was echoed but there is no vulnerability: a naive oracle reports a false positive.
- **Tools**: the slide's list is from the 2000s (SPIKE Proxy, HP WebInspect, IBM AppScan, OWASP WebScarab, Wapiti); today the common ones are OWASP ZAP and Burp Suite. They are the web application scanners of Lecture 6, Slide 24. Some crawl the site by themselves to find forms and parameters; others act as a proxy, intercepting the traffic produced by a person or by a functional test suite and replaying it with modifications, which reaches pages that a crawler would not find (for instance behind a login).

## Smarter fuzzing (pages 15-19)

### Slide 15 · Smarter fuzzing

> - Mutation-based fuzzers
>   - Apply random mutations to existing valid input
>     - E.g., observe network traffic then replay with some modifications
>   - More interesting valid input than just random input
> - Generation-based a.k.a. grammar-based fuzzers
>   - Generate semi-well-formed input from scratch based on some knowledge of file format or network protocol
>     - More work to construct the fuzzer
> - Evolutionary fuzzers
>   - Observe how input is processed to learn which mutations are interesting
> - Whitebox approaches
>   - Analyze the code to determine interesting inputs

**Expansion.** The four families, from the least to the most knowledge of the program, each with its own slides:

- **Mutation-based** (Slide 16): start from valid examples and change them at random. No knowledge of the format; the examples carry it.
- **Generation-based** (Slides 17-18): build inputs from a description of the format, a grammar or a specification. Knowledge of the format, written by hand.
- **Evolutionary** (Slides 28-29): mutation guided by feedback from the running program, in practice code coverage. A little knowledge of the code, obtained automatically by instrumentation ("grey box").
- **Whitebox** (Slides 20-27): analyse the code, with symbolic execution, to compute the inputs that take new paths. Full knowledge of the code.

The *semi-well-formed* input of the second family is the key idea of all smart fuzzing: input correct enough to pass the first checks of the parser, and wrong enough to exercise the error handling and corner cases behind them.

### Slide 16 · Mutation-based fuzzing

> - Supply well-formed input
>   - Generate random changes to that input
> - No assumption about input
>   - Only assumes that variants of well-formed input may cause problems
> - Easy to setup and not dependent on program details
> - May be strongly biased by the initial input
> - Still prone to problems:
>   - May rerun the same path over again
>   - May be hard to generate inputs for certain paths
>
> *Example*: zzuf http://sam.zoy.org/zzuf/

**Expansion.** A **mutation-based** fuzzer takes a set of valid sample inputs (the *seeds* or *corpus*) and produces variants: flipping bits, replacing, inserting or deleting bytes, repeating chunks.

- *Why it works*: a mutated valid file is mostly valid, so it gets past the first checks of the parser, unlike pure random bytes. How cheap this can be was shown by Charlie Miller in 2010 ("Babysitting an army of monkeys"): a mutation fuzzer of five lines of Python, run with a large set of sample files on four programs (Adobe Reader and Apple's Preview for PDF, Microsoft PowerPoint and OpenOffice Impress for presentations), produced a long list of crashes.
- *Bias*: the fuzzer explores the neighbourhood of its seeds. Starting from JPEG files, it will hardly ever exercise the PNG decoder of an image library; the choice of seeds decides what gets tested.
- *Blindness*: without feedback, it cannot tell whether a variant reached new code or ran the same path as a thousand others, and paths guarded by a narrow condition (a magic value, a checksum) are still out of reach. The evolutionary fuzzers of Slides 28-29 add exactly this feedback.
- *zzuf* (by Sam Hocevar) is a "transparent" mutation fuzzer: it intercepts the program's reads of files and network data and flips random bits in what the program receives, so the program needs no change at all.

### Slides 17-18 · Generation-based fuzzing

> (17)
>
> - For a given file format or a communication protocol, a generational fuzzer tries to generate files or data packets slightly malformed or hit corner cases in the spec
> - Possible start:
>   - grammar defining legal input or
>   - data format specifications
> - Typical things to fuzz
>   - Many/all possible values for a specific field
>     - Esp undefined values or values Reserved for Future Use (RFU)
>   - Incorrect lengths, lengths that are zero, payloads too short/long
>
> Tools to build such fuzzers SNOOZE, SPIKE, Peach Fuzz, …
>
> (18)
>
> - Can be more accurate but at a cost
>
> Pros: More complete search
>
> - Values more specific to the program operations
> - Can account for dependencies between inputs
>
> Cons: more work
>
> - Retrieve the specification (is there one?)
> - Write the generator - ad hoc
>
> Need to do it for each program and each format

**Expansion.** A **generation-based** fuzzer knows the format: from a grammar or a specification it builds each message field by field, keeping the structure correct and choosing the values to stress the program.

- *What to fuzz.* Every possible value of a field, especially those the specification leaves undefined or *reserved for future use*: code for values that "cannot happen" is rarely tested. And above all **lengths**: a length field that disagrees with the data that follows. Heartbleed (2014) was exactly a payload too short for its length field: the OpenSSL heartbeat code trusted the length claimed in the message and sent back that many bytes of its own memory.
- *Dependencies between inputs.* Checksums, lengths, offsets and the order of the messages of a protocol depend on other parts of the input. A generator computes them correctly (or breaks them on purpose, one at a time), so its inputs get past the checks that stop random mutations (Lecture 6, Slide 28).
- *Cost.* Somebody must find the specification (proprietary formats often have none), write the model of the format and keep it up to date, for every program and every format.
- *Tools.* SPIKE (2002, block-based: a message is described as nested blocks whose lengths are computed automatically), Peach (formats described in XML models), SNOOZE (stateful network protocols, 2006), and more recent ones such as boofuzz. Grammar-based generation is also used for programming languages: Csmith generates random C programs to test compilers, and browsers are fuzzed with generated JavaScript and HTML.

### Slide 19 · CVEs suggest fuzzing file formats

> Microsoft Security Bulletin MS04-028
>
> Buffer Overrun in JPEG Processing (GDI+) Could Allow Code Execution
>
> Impact of Vulnerability: Remote Code Execution
>
> Maximum Severity Rating: Critical
>
> Recommendation: Customers should apply the update immediately
>
> - Root cause: a zero sized comment field, without content.
>
> CVE-2007-0243
>
> Sun Java JRE GIF Image Processing Buffer Overflow Vulnerability
>
> Critical: Highly critical Impact: System access Where: From remote
>
> *Description*: A vulnerability has been reported in Sun Java Runtime Environment (JRE), which can be exploited by malicious people to compromise a vulnerable system. The vulnerability is caused due to an error when processing GIF images and can be exploited to cause a heap-based buffer overflow via a specially crafted GIF image with an image width of 0. Successful exploitation allows execution of arbitrary code.
>
> Note *buffer overflow in* (native library of) *a memory-safe language*

**Expansion.** Two real vulnerabilities caused by exactly the "lengths that are zero" of Slide 17. On the slide the bulletin titles are in blue, the root causes in red, and the labels "Impact of Vulnerability", "Maximum Severity Rating", "Recommendation", "Critical", "Impact" and "Where" are underlined.

- **MS04-028** (September 2004): GDI+, the Windows graphics library, overflowed a buffer when decoding a JPEG file. A JPEG comment segment starts with a 2-byte length that *includes* the two length bytes, so the length of the content is the length minus 2. With a declared length of 0 or 1 the subtraction goes below zero, and as an unsigned number it becomes huge: the decoder copied far more data than the buffer could hold. Any program that displayed images through GDI+ (web browsers, e-mail clients, Office) could be attacked with an image. Proof-of-concept exploits were published within about a week of the bulletin, and malicious JPEG files were soon posted to newsgroups.
- **CVE-2007-0243** (January 2007): the Java runtime overflowed a heap buffer when decoding a GIF image whose width was 0, so a web page with an applet could run code on the visitor's machine.
- **The note**: Java is memory-safe, but its image decoders were written in C and called through native code. The guarantees of Lecture 19 hold only for the Java code; native libraries are part of the trusted computing base, and they are written in an unsafe language (Lecture 19, Slides 25-26).
- *The lesson*: parsers of complex binary formats (images, fonts, documents, video) receive untrusted data from everywhere and are full of length and size fields, so they are the prime target of fuzzing. They still are: in 2023 a heap overflow in libwebp, the WebP image decoder used by all major browsers (CVE-2023-4863), was exploited in the wild.

## Whitebox fuzzing with symbolic execution (pages 20-27)

### Slide 20 · Whitebox fuzzing using symbolic execution

> - Basic problem with fuzzing: how can we generate inputs that trigger interesting code executions?
> - Fuzzing the following code is unlikely to hit the error case

\`\`\`c
int foo(int x) {
    y = x+3;
    if (y==13) abort(); // error
}
\`\`\`

> The idea behind whitebox fuzzing: if we know the code, then by analysing the code we can find interesting values to try
>
> SAGE (Scalable Automated Guided Execution) is a tool from Microsoft Research that uses symbolic execution of x86 binaries to generate test cases

**Code analysis.**

- *Random input.* The error is reached only when \`x + 3 == 13\`, that is for \`x = 10\`. A random 32-bit integer is 10 with probability 1 in 2³² (about one in four billion): a black-box fuzzer will essentially never get there.
- *Whitebox.* Reading the code, the condition on the path to \`abort()\` is \`x + 3 == 13\`; a constraint solver answers \`x = 10\` at once. This is the whole idea of the following slides: turn the conditions along a path into equations, and solve them.
- (\`y\` is not declared, and \`foo\` returns no value: the code is a sketch.)

### Slides 21-22 · Whitebox fuzzing using symbolic execution / Symbolic execution

\`\`\`c
m(int x,y){
      x = x + y;
      y = y - x;
      if (2*y > 8)
      { ...
      }
      else
      if (3*x < 10){ ...
                   }
}
\`\`\`

> (21) Which values should we provide for x and y to trigger execution of the two if-branches?
>
> (22)
>
> If x=N and y=M
>
> x becomes N+M
>
> y becomes M-(N+M) = -N
>
> if-branch taken if -2N > 8, i.e., N < -4
>
> Second if-branch taken if N>= -4 and 3(M+N) < 10
>
> SMT solvers are tools that can simplify such constraints and produce test data that satisfy them, or prove that they are not satisfiable
>
> This generates test data automatically and with good coverage

**Code analysis.** Slide 21 asks the question next to the code; Slide 22 shows the same code with the symbolic execution written on the right, each line next to the statement it describes.

- *Symbolic execution.* The inputs get symbolic values, \`x = N\` and \`y = M\`. The first assignment makes \`x = N + M\`; the second makes \`y = M - (N + M) = -N\`. The first test, \`2*y > 8\`, becomes \`-2N > 8\`, that is \`N < -4\`; the second test is reached only when the first fails, so its *path condition* is \`N ≥ -4\` and \`3(N + M) < 10\`.
- *Test data.* One input per path, from a solver: \`x = -5, y = 0\` takes the first branch (then \`x = -5\`, \`y = 5\`, and \`2*5 = 10 > 8\`); \`x = 0, y = 0\` takes the second (\`3*0 < 10\`); \`x = 0, y = 10\` takes neither (\`3*10 = 30\`). Three tests, full branch coverage.
- *SMT solvers* (Satisfiability Modulo Theories: logic plus arithmetic, arrays, bit-vectors), such as Z3 from Microsoft Research, solve these path conditions or prove them unsatisfiable, which means that the path is dead code.
- *Machine integers.* The slide computes with mathematical integers. With 32-bit arithmetic, extreme values wrap around: for \`N = -2³¹\`, \`-N\` is again \`-2³¹\` and \`2*y\` is 0, so the first branch is not taken although \`N < -4\` (in Java; in C, signed overflow is undefined behaviour). Solvers can model machine integers exactly as bit-vectors, which is how SAGE reasons about x86 code.
- (*Slips*: \`int x,y\` is not a valid parameter list and \`m\` has no return type. On the slide the minus sign in \`y = y - x\` is an en dash; in real C it must be the ASCII \`-\`.)

### Slide 23 · Symbolic execution for test generation

> - Symbolic execution can be used to automatically generate test cases with good coverage
> - *Basic idea*: instead of working with concrete values, variables are given symbolic values and the program is executed with these symbolic values to see if certain points in the program are reached
> - Drawback of symbolic execution
>   - It is very expensive
>   - “state explosion” with loops
> - SAGE mitigates this by using a single symbolic execution to generate many test inputs for many execution paths

**Expansion.** Why symbolic execution does not simply replace testing:

- **Path explosion.** Every branch that depends on the input doubles the number of paths: 30 independent \`if\`s give about a billion paths, and a loop whose number of iterations depends on the input gives a path for every possible count, without limit.
- **Solving is expensive.** Each path condition is a query to a solver, and some constraints (non-linear arithmetic, hash functions, floating point) are hard or impossible to solve.
- **The environment.** System calls, libraries and the OS must be modelled or executed concretely.

The practical answer is **concolic** (concrete + symbolic, or *dynamic symbolic*) execution, already met in Lecture 6, Slide 30 (DART and CUTE in 2005, then KLEE and SAGE): run the program on a concrete input, record the symbolic constraints of the branches along that single path, then negate them to obtain inputs for the neighbouring paths. Where the constraints are too hard, the concrete values are used instead, so the method never gets stuck. SAGE's **generational search** takes one run, whose path condition has *n* constraints, and produces *n* new inputs at once, one for each negated constraint: many tests from a single symbolic execution, which is the point of the last bullet. Slides 24-26 show it at work.

### Slides 24-26 · SAGE example symbolic execution / SAGE example

\`\`\`c
void top(char input[4]) {
    int cnt = 0;
    if (input[0] == 'b') cnt++;
    if (input[1] == 'a') cnt++;
    if (input[2] == 'd') cnt++;
    if (input[3] == '!') cnt++;
    if (cnt >= 3) crash();
}
\`\`\`

> (24) Which would be interesting test cases and how to find them?
>
> (25) SAGE executes the code for some concrete input, say ‘good’
>
> It then collects path constraints [i₀ != ‘b’, i₁ !=‘a’, …] for an arbitrary symbolic input, say i₀i₁i₂i₃
>
> (26) Based on this one execution, combining all these constraints now yields 16 test cases
>
> Note: the initial execution with input ‘good’ was not very interesting, but the other ones are

![Lecture 25, page 26](L25_p26.webp "50% 1400x560")

**Figure (page 26).** A binary tree of all the paths of \`top\`. From the root, each level splits on one character of the input: the left edge keeps the constraint observed on the run with \`good\` (i₀ != ‘b’, then i₁ != ‘a’, i₂ != ‘d’, i₃ != ‘!’), the right edge negates it (i₀ = ‘b’, …). The 16 leaves, from left to right, are labelled with the input that follows each path and, above it, the final value of \`cnt\`: good 0, goo! 1, godd 1, god! 2, gaod 1, gao! 2, gadd 2, gad! 3, bood 1, boo! 2, bodd 2, bod! 3, baod 2, bao! 3, badd 3, bad! 4. The edge labels are written only along the leftmost and rightmost paths; on the right the third and fourth labels read "i₁ = ‘d’" and "i₂ = ‘!’" where they should read i₂ and i₃, and the bottom-left one is written "I₃".

**Code analysis.** The code is the example of the paper that presented SAGE (Godefroid, Levin and Molnar, "Automated Whitebox Fuzz Testing", NDSS 2008); the same code appears on Slides 24 and 25.

- *What it does.* It counts how many of the four characters match \`bad!\` and crashes when at least three do.
- *Random input.* A random 4-byte input crashes with probability about 4 × (1/256)³ ≈ 2.4 × 10⁻⁷, about one in four million. Mutating \`good\` at random is not much better.
- *SAGE.* The run with \`good\` takes the "not equal" side of all four tests, so its path condition is i₀ != ‘b’ ∧ i₁ != ‘a’ ∧ i₂ != ‘d’ ∧ i₃ != ‘!’ (the run itself is uninteresting: \`cnt\` is 0, as the note says). Keeping or negating each of the four constraints gives the 2⁴ = 16 combinations of the tree, each solved into an input that follows that path: 16 test cases, one per path, of which five (gad!, bod!, bao!, badd, bad!) reach \`crash()\`.
- *Generational search.* SAGE does not solve all the combinations at once: from \`good\` it negates each constraint in turn and gets four new inputs (bood, gaod, godd, goo!); from each of these it negates the constraints after the one it changed, and so on. The search covers the 16 paths in four generations (1, 4, 6, 4 and 1 inputs), and the first crashing inputs appear in the third.

### Slide 27 · SAGE successful?

> SAGE proved successful at uncovering security bugs
>
> - Microsoft Security Bulletin MS07-017 aka CVE-2007-0038 : Critical
> - Vulnerabilities of GDI could allow remote code execution
> - Stack-based buffer overflow in the animated cursor code in Microsoft Windows 2000 SP4 through Vista allows remote attackers to execute arbitrary code or cause denial of service …
> - Security vulnerability in parsing the ANI-format. SAGE generated a well formed ANI file triggering the bug, without knowing the ANI format
> - First experiments also found bugs in handling a compressed file format, media file formats, and generated 43 test cases to crash Office 2007
> - https://redmondmag.com/articles/2011/07/21/microsoft-credits-sage-for-finding-software-security-flaws.aspx

**Expansion.**

- **The ANI bug** (MS07-017, April 2007): Windows parsed animated cursor files (\`.ani\`) when displaying them, for instance in a web page or an e-mail, and copied a header chunk whose size was taken from the file into a fixed-size buffer on the stack. It was exploited in the wild before the patch, and it was a variant of a similar flaw already patched in 2005 (MS05-002): exactly the kind of variant that an automatic tool finds and a human review of the old patch misses.
- **Without knowing the format**: SAGE started from a valid file and derived the new inputs from the constraints of the parsing code, so the parser itself "taught" it the format.
- **At scale**: Microsoft ran SAGE continuously on hundreds of machines during the development of Windows 7, and according to its authors (Godefroid, Levin and Molnar, *Communications of the ACM*, 2012) it found about a third of all the bugs discovered by file fuzzing in that period, after the other fuzzers had already run.

## Evolutionary fuzzing (pages 28-29)

### Slide 28 · Evolutionary Fuzzy Testing

> Downside of generation-based fuzzing
>
> - Lots of work to write code to do the fuzzing, even if you use tools to generate this code based on some grammar
>
> Downside of mutation-based fuzzer
>
> - Chance that random changes in input hits interesting cases is small
>
> \`afl\` (American Fuzzy Lop) takes an *evolutionary approach* to learn interesting mutations based on measuring code coverage
>
> - Basic idea: if a mutation of the input triggers a new execution path through the code, then it is an interesting mutation and is kept; if not it is discarded
> - By trying mutations of the input and observing their effect on code coverage, \`afl\` can learn what interesting inputs are

**Expansion.** **afl** (Michał Zalewski, 2013, named after a breed of rabbit) works like natural selection on a population of inputs:

1. The *population* is a queue of inputs, initially the seeds.
2. Each input is *mutated* many times (Slide 29).
3. Each mutant is run on the instrumented program, which records the code it covered.
4. *Selection*: a mutant that covers something new (a new edge of the control-flow graph, or a known edge a different number of times) is added to the queue; all the others are thrown away.

Coverage is the fitness function, so the population drifts, one useful mutation at a time, towards inputs that go deeper into the program, which neither a generator written by hand nor blind mutation achieves cheaply. The best-known demonstration is Zalewski's "pulling JPEGs out of thin air" (2014): started on a JPEG decoder with a file containing only the word "hello", afl produced valid JPEG images after a day or two, having learnt the format purely from which inputs reached new code. afl and its successors (AFL++, libFuzzer, honggfuzz) are now the standard tools; Google's OSS-Fuzz runs them continuously on more than a thousand open-source projects and by May 2025 had helped find and fix more than 13,000 vulnerabilities and 50,000 bugs. Echidna (Slide 5) uses the same feedback: it keeps the transaction sequences that increase coverage.

### Slide 29 · afl

> - Supports programs written in C/C++/ObjectiveC
> - Code instrumented to observe execution paths
>   - If source code available, by using a modified compiler
>   - If source code is not available by running code in emulator
> - Code coverage represented as a 64KB bitmap, where control flow jumps are mapped to changes in this bitmap
>   - Different executions could result in the same bitmap but chances are small
> - Mutation strategies include: bit flips, incrementing/decrementing integers, using pre-defined interesting integer values such as 0, -1, MAX_INT, …, deleting/combining/zeroing input blocks
>
> NO need to specify the input format !

**Expansion.** How afl works inside.

- **Instrumentation.** With the source code, afl's compiler wrappers (\`afl-gcc\`, \`afl-clang-fast\`) add a few instructions to every basic block of the program; without it, the program runs in a modified QEMU emulator that does the same at run time, a few times slower.
- **The bitmap.** Each basic block gets a random identifier; on every jump the instrumentation updates the shared 64 KB map at position \`current ^ (previous >> 1)\`, so each *edge* (from one block to the next) has its own counter. The counters are grouped in buckets (1, 2, 3, 4-7, 8-15, …, 128+ hits), so that running a loop many more times also counts as new behaviour. Two different edges may fall on the same position of the map (a collision), but with 65,536 positions this is rare for programs of normal size, which is the sub-bullet of the slide.
- **Mutations.** First a deterministic stage on each input (walking bit flips and byte flips, adding and subtracting small numbers, overwriting with interesting values such as 0, -1, 127, 255, \`MAX_INT\`), then a "havoc" stage of random stacked mutations, and the *splicing* of two inputs of the queue into one: the "combining" of the slide. Dictionaries of tokens (Slide 12) can be added for formats with keywords.
- **No input format.** All the knowledge of the format comes from the feedback; that is the advantage over generation-based fuzzing (Slides 17-18). The weakness that remains is the one of Slide 20: a check such as \`x == 0x12345678\` gives no partial coverage reward, and modern fuzzers attack it by splitting comparisons into single bytes or by calling a concolic engine when they get stuck (hybrid fuzzing, as in Lecture 6, Slide 30).

## Conclusions (page 30)

### Slide 30 · Conclusions

> - Fuzzing is a good technique to find an interesting class of security flaws
> - The bottleneck: how to do smart fuzzing without too much effort
> - Current approaches include
>   - Whitebox fuzzing based on symbolic execution
>   - Evolutionary mutation-based (grey box) fuzzing
>   - Black box (mutational and generation)
> - Emerging generation of tools that not only tries to find security flaws but also to build exploits for them

**Expansion.** The lecture in a few points.

- The *interesting class* is that of the flaws a cheap oracle can see: crashes, hangs and memory errors in code that parses untrusted input. Logic flaws (a missing authorisation check, a wrong price) are found only if the oracle knows the rule, that is if someone writes the property, as with assertions and Echidna's properties (Slide 5).
- The three approaches differ in how much they know about the program: nothing (black box: mutation or generation from a model of the input), coverage feedback from instrumentation (grey box: afl), the full code through symbolic execution (white box: SAGE). In practice they are combined.
- *Exploit generation*: in the 2016 DARPA Cyber Grand Challenge, fully automatic systems found vulnerabilities in unknown programs, wrote exploits for them and patched them, competing against each other; the winner, Mayhem (ForAllSecure, from research at Carnegie Mellon), combined symbolic execution and fuzzing. More recently, Google has used language models to write the fuzz targets for OSS-Fuzz and to look for vulnerabilities, finding real bugs in projects such as OpenSSL and SQLite (2024).
`;export{e as default};