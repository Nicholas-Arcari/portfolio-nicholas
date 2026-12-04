var e=`Lecture 23 is about **sandboxing**: limiting at run time what each part of a system may do, so that a flaw or a piece of malicious code in one part cannot harm the rest. It starts from **compartmentalisation** and the principle of least privilege (Lecture 10) and shows why **classic OS access control** is not enough: its TCB is huge, its policies are complex, and it cannot control anything *inside* a process. It then shows how **safe programming languages** such as Java and .NET sandbox components *within* a process, with **code-based access control** (protection domains, permissions and policies) enforced by **stack walking**, also called stack inspection, and its two modifiers, enable and disable permission; a TOCTOU pitfall closes this part. For unsafe languages such as C it presents **hardware-based sandboxing**: secure enclaves, Intel SGX and execution-aware memory protection, which can keep even the operating system out of the TCB. It ends with three attacker models and a recap. The PDF has no title slide, and the numbers printed on the slides (2 to 60) are those of a longer original deck, so here, as in the other lectures, the slides are numbered by PDF page. The slide deck has 50 pages.

## Compartmentalisation (pages 1-5)

### Slide 1 · Overview

> 1. Compartmentalisation
> 2. Classic OS access control
>    - compartmentalisation *between* processes
> 3. Language-level access control
>    - compartmentalisation *within* a process
>    - by sandboxing support in safe programming languages
>      - notably Java and .NET
> 4. Hardware-based sandboxing
>    - compartmentalisation *within* a process, also for unsafe languages

**Expansion.** The four parts apply one idea: split a system into compartments and give each one only the rights it needs. What changes from part to part is *who enforces the boundaries* and *how fine* they are.

- *Classic OS access control* (Slides 6-13): the operating system separates **processes**, each with its own memory and the rights of a user, so the compartments are whole programs.
- *Language-level access control* (Slides 14-43): in a **safe** language, memory-safe and type-safe (Lecture 19), the virtual machine can also separate components that run in the **same** process, for instance a trusted library and a plugin downloaded from the Internet.
- *Hardware-based sandboxing* (Slides 44-47): the processor itself isolates a piece of code and its data. This works for **unsafe** languages such as C and C++ too, where the language cannot help, because the protection does not depend on the rest of the program behaving well.

Slide 48 compares the attackers each mechanism protects against, and Slides 49-50 sum up. Lecture 1, Slides 58 and 63, had listed sandboxing and code-based access control among the countermeasures of language-based security: this lecture is where they are treated.

### Slide 2 · Compartmentalisation examples

> Compartmentalisation can be applied on many levels
>
> - In an organisation
>   - eg terrorist cells in Al Qaida or extreme animal rights group
> - In an IT system
>   - eg different machines for different tasks
> - On a single computer, eg
>   - different processes for different tasks
>   - different user accounts for different task
>   - partition your hard disk & install 2 OSs
>   - use virtual machines to isolate tasks
> - Inside a program
>   - different ‘modules’ with different tasks

**Expansion.** The same idea at every scale. Lecture 10, Slides 20-27, presented it as a design principle, with the analogy of the watertight compartments of a ship.

- *Organisations*: clandestine groups are organised in **cells** whose members know only the members of their own cell, so a member who is caught, or who becomes an informer, can expose one cell and not the whole network. Companies apply the same idea with *need to know* and separation of duties.
- *IT systems*: the web server on one machine and the salary database on another (the example of Lecture 10, Slide 22), so that an attacker who takes over the web server must still break into a second machine.
- *A single computer*: separate processes and separate user accounts rely on the OS, which Lecture 10, Slide 22, calls a poor compartmentaliser. Two operating systems on two partitions run one at a time, although each can read the other's disk unless it is encrypted. Virtual machines (Lecture 10, Slides 24-26) are separated by a hypervisor, whose code is much smaller than an OS kernel.
- *Inside a program*: modules with different tasks. This is the level that Slides 14-43 make enforceable.

### Slide 3 · Compartmentalisation example: SIM card in phone

> A SIM provides some trusted functionality (with a small TCB) to a larger untrusted application (with a larger TCB)

![Lecture 23, page 3](L23_p03.webp "50% 1400x628")

**Figure.** On the left, a SIM card under a small box "trusted functionality". On the right, a box "untrusted application" on top of a green bar "OS" with the Android logo, which stands on a black bar "main CPU". A dotted arrow labelled "calls" goes from the untrusted application to the trusted functionality.

**Expansion.** The **TCB** (*Trusted Computing Base*, see Lecture 1, Slide 59) of a piece of functionality is the set of hardware and software whose correctness its security depends on.

- The SIM (*Subscriber Identity Module*) is a smart card with its own processor and memory. It stores the subscriber's secret key (Ki in GSM, K in 3G, 4G and 5G) and uses it to answer the network's authentication challenges. The key never leaves the card: the phone can only ask the SIM to compute an answer.
- The trusted functionality, authentication and the PIN check, therefore has a small TCB: the SIM's chip and its small operating system. The apps run on the main CPU under Android, whose TCB has millions of lines of code.
- Malware on a compromised phone can ask the SIM to authenticate for as long as it controls the phone, but it cannot read the key and clone the card. An eSIM keeps the same structure, with the secure chip soldered onto the board.

### Slide 4 · Compartmentalisation for security

> 1. Divide systems into chunks - aka compartments, components,…
>
>    Different compartments for different tasks
> 2. Give minimal access rights to each compartment
>
>    aka principle of least privilege
> 3. Have strong encapsulation between compartments
>
>    so flaw in one compartment cannot corrupt others
> 4. Have clear and simple interfaces between compartments
>
>    exposing minimal functionality
>
> Benefits:
>
> - a. reduces TCB (Trusted Computing Base) for certain security-sensitive functionality
> - b. reduces the impact of any security flaws.

**Expansion.** The four steps are a recipe that the rest of the lecture applies at different levels.

1. *Divide*: choose the compartments (processes, classes and packages, enclaves).
2. *Least privilege* (Lecture 10, Slides 15-19): each compartment gets only the rights its task needs, so a compromised compartment can do little.
3. *Strong encapsulation*: a compartment must not be able to reach into another one, for instance by writing into its memory. Processes get this from the OS, Java components from memory and type safety (Slide 14), enclaves from the processor.
4. *Clear and simple interfaces*: the only way into a compartment is its interface, so the interface is its attack surface (Lecture 10, Slides 28-30), which must expose as little as possible and check every input.

The benefits: (a) security-sensitive functionality depends only on its own compartment and on the mechanism that enforces the boundaries, which is less code to get right and to review; (b) a flaw in one compartment, a buffer overflow for instance, gives the attacker only that compartment's rights. The Chrome browser (Slide 13) and Android, where every app runs as its own Linux user (Slide 12), are examples.

### Slide 5 · Sandboxing

> Runtime access control aka sandboxing is one of the standard ways to provide compartmentalisation.
>
> This involves
>
> 1. rights/permissions and
> 2. policies that give rights to parties - ie. that specify who is allowed to do what

**Expansion.** A **sandbox** is the box of sand in which children play: whatever happens inside stays inside. In security the word was used in this sense by Robert Wahbe, Steven Lucco, Thomas Anderson and Susan Graham in their paper on *software fault isolation* (1993), which confined untrusted modules within one address space, and it became widely known with the Java applet sandbox (1995).

- *Runtime access control* means that every attempt to use a resource (open a file or a network connection, call a sensitive method) is checked while the program runs, by a **reference monitor**. James P. Anderson's 1972 report for the US Air Force defined its requirements: it must mediate every access, it must be tamper-proof, and it must be small enough to be verified.
- The two ingredients on the slide are those of every access-control system: **permissions**, the rights such as "read file X", and a **policy** that says which party has which permission. Slide 20 adds the third ingredient, the parties themselves: users for the OS, protection domains for Java.

## Classic OS access control (pages 6-13)

### Slide 6 · Classical OS-based security (reminder)

![Lecture 23, page 6](L23_p06.webp "50% 1400x849")

**Figure.** Two orange boxes, "process A" and "process B", stand on a green bar "OS (incl. file system)", which stands on a black bar "Hardware (CPU, memory, I/O peripherals)"; under it, pictures of a processor, a memory module, a hard disk and a monitor. An arrow goes from process A down through the OS to the hardware, with a cartoon policeman beside it. A second policeman stands on an arrow from process A to process B, marked with a lightning bolt. On the left, a scroll lists the OS's "access control rights & policies".

**Expansion.** The picture is the classic **reference monitor** of Slide 5, with the OS kernel as the policeman.

- *Access to resources*: a process cannot touch the hardware directly. It asks the kernel through system calls (open this file, send this packet), and the kernel checks each request against the rights and policies before carrying it out: for files, the permission bits and access-control lists of the file system.
- *Isolation between processes*: each process has its own virtual address space, enforced by the processor's memory management unit under the kernel's control, so process A cannot read or write the memory of process B (the arrow with the lightning bolt). Processes interact only through channels that the kernel controls: files, pipes, sockets, signals.
- The rights belong to the **user** on whose behalf a process runs. The next slides question this choice.

### Slide 7 · Signs of OS access control

![Lecture 23, page 7](L23_p07_1.webp "33% 600x550")

![Lecture 23, page 7 (2)](L23_p07_2.webp "48% 860x480")

![Lecture 23, page 7 (3)](L23_p07_3.webp "50% 940x453")

**Figure.** Three screenshots of access-control prompts. An iPhone dialog, "Allow "Whisper" to access the following?", with a switch for **Notifications** ("Notifications may include alerts, sounds, and icon badges.") and one for **Location** ("Location data may include data collected from GPS."). The Windows **User Account Control** dialog: "Windows needs your permission to continue. If you started this action, continue." for "Advanced System Settings, Microsoft Windows", with the buttons Continue and Cancel and the note "User Account Control helps stop unauthorized changes to your computer." An iPhone alert, "“Google Maps” Would Like to Use Your Current Location", with the buttons Don’t Allow and OK.

**Expansion.** These dialogs are where users meet the OS's access control.

- On phones every app is sandboxed, and sensitive permissions (location, camera, microphone, contacts, notifications) are granted by the user when the app first needs them. iOS asks at the first use, and Android does so since version 6.0 (2015); earlier Android versions listed all the permissions at installation, to be accepted all together or not at all.
- **User Account Control** (UAC) appeared in Windows Vista (2007): even an administrator's programs run with the rights of a standard user, and Windows asks for confirmation before a program obtains administrator rights. The dialog runs on a separate *secure desktop*, so that other programs cannot click "Continue" for the user.
- Prompts make the user part of the TCB, and they work only if they are rare and understandable: too many of them teach users to click "OK" without reading (the principle of psychological acceptability, Lecture 10, Slide 47).

### Slide 8 · Problems with OS access control

> 1. Size of the TCB
>
>    The Trusted Computing Base for OS access control is huge so there *will* be security flaws in the code. The only safe assumption: a malicious process on a typical OS (Linux, Windows, BSD, iOS, Android, ...) *will* be able to get superuser/root/administrator rights.
> 2. Too much complexity
>
>    The languages to express access control policy are very complex, so people *will* make mistakes
> 3. Not enough expressivity / granularity
>
>    Eg the OS cannot do access control *within* process, as processes are the ‘atomic’ units
>
> Note the fundamental conflict between the need for expressivity and the desire to keep things simple.

**Expansion.** On the slide the word "huge" is written in letters three times bigger than the rest.

1. *Size of the TCB*: OS access control depends on the whole kernel, drivers included, which for Linux is tens of millions of lines of C, and Windows is comparable. Every year brings *local privilege escalation* bugs that let an unprivileged process become root, such as Dirty COW (CVE-2016-5195) and Dirty Pipe (CVE-2022-0847) in Linux, so a design must assume that a malicious process will eventually get administrator rights.
2. *Complexity*: access-control languages have many concepts (users, groups, permissions, inheritance, rules that deny as well as allow), and administrators and developers get them wrong. Slides 9-10 give an example.
3. *Granularity*: for the OS a process is one subject with one set of rights, so it cannot treat a plugin differently from the browser that loaded it (Slide 11).

The last sentence is the dilemma of every access-control system: a more expressive policy language can say exactly what is needed, but it is harder to understand and to get right. Lecture 10, Slide 21, described the same tension between compartmentalisation and keeping things simple.

### Slide 9 · Complexity problem (resulting in privilege escalation)

> UNIX access control uses 3 permissions (\`rwx\`) for 3 categories of users (\`owner,group,others\`), for files & directories.
>
> Windows XP uses 30 permissions, 9 categories of users, and 15 kinds of objects.
>
> Example common configuration flaw in XP access control, in 4 steps:
>
> 1. Windows XP uses \`Local Service\` or \`Local System\` services for privileged functionality (where UNIX uses \`setuid\` binaries)
> 2. The permission \`SERVICE_CHANGE_CONFIG\` allows *changing the executable* associated with a service
> 3. But... it *also* allows to change *the account under which it runs*, incl. to \`Local System\`, which gives maximum root privileges.
> 4. Many services mistakenly grant \`SERVICE_CHANGE_CONFIG\` to all \`Authenticated Users\`...

**Expansion.**

- *UNIX*: 3 × 3 permission bits (read, write and execute for the owner, the group and the others), plus the special bits setuid, setgid and sticky. The model is simple, and for some needs too coarse, which is why Linux later added access-control lists as well.
- *Windows* attaches an access-control list to every kind of object (files, registry keys, services, processes, ...), with the numbers on the slide, plus inheritance and entries that deny as well as allow: expressive, and hard to configure correctly.
- *Services* are programs that Windows runs in the background under special accounts: **LocalSystem**, which has more rights than an administrator; **LocalService**, with roughly the rights of an ordinary user; and NetworkService, which can also authenticate on the network as the computer. Services that run as LocalSystem play the role of UNIX's setuid-root programs (Slide 43).
- *The flaw*: each service has its own access-control list, and the right \`SERVICE_CHANGE_CONFIG\` lets its holder reconfigure the service: both the program it runs and the account it runs under. A user holding it can type, for instance, \`sc config <service> binPath= "C:\\evil.exe" obj= LocalSystem\` and then restart the service, or wait for the next reboot: Windows runs \`evil.exe\` as LocalSystem. A service that grants this right to all authenticated users lets every user become the most powerful account of the machine.

Microsoft corrected the permissions of these services in March 2006, with security bulletin MS06-011, "Permissive Windows Services DACLs Could Allow Elevation of Privilege" (CVE-2006-0023), for Windows XP Service Pack 1 and Windows Server 2003.

### Slide 10 · Unintended privilege escalation in Windows XP

> Unintended privilege escalation due to misconfigured access rights of standard software packages in Windows XP:
>
> [S. Govindavajhala and A.W. Appel, Windows Access Control Demystified, 2006]
>
> Moral of the story (1) : KEEP IT SIMPLE
>
> Moral of the story (2) : If it is not simple, check the details

![Lecture 23, page 10](L23_p10.webp "50% 1400x463")

**Figure.** A graph of Windows accounts and groups, from the paper. Arrows, some labelled "member", show group membership: Guest, Limited User and Network Service belong to **Everyone**; Limited User, Network Service and Local Service belong to **Authenticated Users**. The other arrows show how an account can obtain the rights of another, labelled with the software responsible: from Everyone, "Adobe" to *any user of Adobe tools*, "AOL" to *any user of AOL* and, dashed, "Macromedia" to **Local System**; from Authenticated Users, dashed, "uPnP" and "SSDP" to Local System; from Local Service, "uPnP" to Local System; from Server Operators, "uPnP", "NetBT", "SCardSvr" and "SSDP" to Local System; from Power Users, several arrows labelled "many" to Local System.

**Expansion.** Sudhakar Govindavajhala and Andrew Appel (Princeton University) encoded the access-control configuration of Windows XP machines, that is the access-control lists of files, registry keys and services, as logical facts and rules, and let an inference engine search for chains of steps by which one account can obtain the rights of another.

- Besides the Windows services of Slide 9 (UPnP, SSDP, NetBT, SCardSvr), the search found misconfigured packages from Adobe, AOL and Macromedia. When a program installs its files or registry keys writable by Everyone, any user can replace them, and the replaced code runs with the rights of the next user, or service, that uses the program.
- *Moral (1)*: a simpler model leaves less room for mistakes (Lecture 10's principle of simplicity).
- *Moral (2)*: when the model is complex anyway, the configuration must be checked in detail, preferably by a tool like the one in the paper, since nobody can review thousands of access-control lists by hand.

### Slide 11 · Limits in granularity

> OS can’t distinguish components *within* process, so can’t differentiate access control for them, or do access control between them

![Lecture 23, page 11](L23_p11.webp "50% 1400x998")

**Figure.** The picture of Slide 6 with two modules inside process A: "trusted module A", with an angel, and "untrusted module B", with a devil. A red dashed arrow from module B to module A carries a question mark, and so do the two arrows, one solid from module A and one dashed from module B, that lead down to the operating system. The policeman now stands outside the processes, next to the operating system, with a red question mark above it. On the right, process B, reached from process A by the arrow with the lightning bolt.

**Expansion.** For the OS, process A is one subject. The two modules share the address space, so module B can read and write module A's memory, and both have all the rights of the process, so each system call of B is allowed exactly when the same call of A would be. The OS can neither give B fewer rights (it sees only "process A") nor check the calls from B to A, which are plain jumps inside the process. Typical cases are a browser and its plugins, a server and the third-party libraries it links, an editor and its extensions. All the libraries a program depends on run with the program's full rights, which is what makes attacks through compromised dependencies (supply-chain attacks) so effective.

### Slide 12 · Limitation of classic OS access control

> - A process has a fixed set of permissions. Usually, all permissions of the user who started it
> - Execution with reduced permission set may be needed temporarily when executing untrusted or less trusted code. For this OS access control may be too coarse.
>
> Remedies/improvements
>
> - allowing users to drop rights when they start a process
> - asking user approval for additional permissions at run-time
> - using different user accounts for different applications, as Android does
> - split a process into multiple processes with different access rights

**Expansion.** The four remedies, with examples in use today:

- *Dropping rights*: a server starts as root to open port 80 and then switches to an unprivileged user; on Linux, seccomp lets a process give up most system calls; OpenBSD has \`pledge\` and \`unveil\`, with which a program declares the system calls and the files it will still need.
- *Asking at run time*: the prompts of Slide 7.
- *One user per application*: Android gives every app its own Linux user ID, so apps cannot read each other's files, and the OS access control works per application rather than per person.
- *Splitting a process*, also called **privilege separation**: since 2002 OpenSSH has parsed network input in an unprivileged child process, while a small privileged monitor does the rest; Chrome does the same for the browser (Slide 13); the mail servers qmail and Postfix are built as many small processes with different rights.

### Slide 13 · Example: compartmentalisation in Chrome

> The Chrome browser process is split into multiple OS processes
>
> One rendering engine per tab, plus one for trusted content (eg HTTPS certificate warnings)
>
> *no access to local file system and to each other*
>
> One browser kernel with *full user privileges*
>
> - (Complex!) rendering engine is black box for browser kernel
> - Plugins also run as different processes
> - *Advantage: size of the TCB drastically reduced*

![Lecture 23, page 13](L23_p13.webp "50% 963x650")

**Figure.** Four overlapping orange boxes, one behind the other, each "rendering engine: handling HTML, CSS javascript, XML, DOM, rendering", above one green box "browser kernel: cookie & passwd database, network stack, TLS, window management". The texts of the slide sit to the right of the boxes they describe. The Chrome logo on the right of the title (not reproduced).

**Expansion.** The design is that of the paper "The Security Architecture of the Chromium Browser" (2008), by Adam Barth, Collin Jackson, Charles Reis and the Google Chrome team.

- The **rendering engine** parses and runs everything that comes from the web (HTML, CSS, images, JavaScript): it is the most complex and the most exposed part of a browser. Each one runs in a sandboxed process that cannot open files, connections or windows by itself: it can only send requests to the browser kernel, through messages between processes.
- The **browser kernel** runs with the user's rights and holds everything of value: cookies and saved passwords, the network, the disk, the screen. It treats the rendering engines as black boxes: it never trusts their messages, and checks every request, for instance that a download is saved only where the user chose.
- The authors found that about 70% of the vulnerabilities that allowed arbitrary code execution in Internet Explorer, Firefox and Safari over the previous year were in the rendering engine. In Chrome such a bug gives the attacker only a sandboxed process, and a second exploit is needed to escape: this is why real attacks on Chrome chain a bug in the renderer with a sandbox escape.
- Since 2018 Chrome has used **site isolation**: one rendering process per site rather than per tab, so that a compromised renderer, or a side-channel attack such as Spectre, reaches only the data of one site.
- *Plugins* such as Flash and Java were native code with the user's full rights. Running them in separate processes, and later sandboxing them, limited the damage, until browsers dropped them altogether; Flash ended in 2020.

## Language-level access control (pages 14-28)

### Slide 14 · Access control at the language level

> In a safe programming language, access control can be provided *within* a process, at language-level, because interactions between components can be restricted & controlled
>
> This makes it possible to have security guarantees in the presence of untrusted code (which could be malicious or just buggy)
>
> - *Without memory-safety, this is impossible. Why?*
>
>   Because B can access any memory used by A
> - *Without type-safety, it is hard. Why?*
>
>   Because B can pass ill-typed arguments to A's interface

![Lecture 23, page 14](L23_p14.webp "50% 1055x322")

**Figure.** Between the first two paragraphs, an orange box "process" containing "trusted module A", with an angel, and "untrusted module B", with a devil; a policeman stands on a dotted arrow from B to A.

**Expansion.** In a safe language module B can affect module A only through A's interface: by calling A's methods, using the fields A makes visible, passing objects to it. The runtime can therefore put a reference monitor on these interactions, as the OS does on system calls.

- *Without memory safety it is impossible*: in C, module B can compute any address and read or overwrite A's data, its function pointers or the return addresses on the stack (Lecture 3). No check on the interface helps, because B does not need the interface.
- *Without type safety it is hard*: B could pass an integer where A expects a reference and make A read or write any address, or pass an object of an unexpected class that breaks A's invariants. Type-confusion attacks (Lecture 19, Slides 27-28) are exactly how most escapes from the Java sandbox worked.
- This is why Lecture 19, Slide 2, notes that sandboxing needs memory and type safety, and why the virtual machine and the bytecode verifier, which checks downloaded code before it runs, are part of the TCB of the sandbox (Lecture 19, Slide 26).

### Slide 15 · Language-level sandboxing

![Lecture 23, page 15](L23_p15.webp "50% 1400x1074")

**Figure.** The picture of Slide 11 with one addition: inside process A, below the two modules, a box "Execution engine (eg Java or . NET VM)" with its own policeman. Dotted arrows lead from both modules to that policeman, and from it down to the operating system; the OS's policeman still stands outside the process, next to the operating system.

**Expansion.** The **execution engine**, the Java Virtual Machine or .NET's Common Language Runtime, runs inside the process and is the modules' only way to the OS: every file or network operation goes through the platform's library classes, which consult the VM's reference monitor before acting. The OS still checks the process as a whole, so a module can do only what both the VM and the OS allow. This is the execution engine that "isolates code from hardware" of Lecture 19, Slide 16.

### Slide 16 · Extensible applications

> Sandboxing individual parts of a program is useful if you trust some parts less than others
>
> This is especially the case for extensible applications, where at runtime an application can extend itself

![Lecture 23, page 16](L23_p16.webp "50% 1400x528")

**Figure.** A cloud "Internet" on the left. An arrow labelled "Code extension", with a puzzle piece, goes from it to a red box "P", a program made of puzzle pieces, which runs on a teal bar "OS" above a green bar "Resources".

**Expansion.** An *extensible application* loads new code while it runs. Without a sandbox, the code extension becomes part of program P and gets all of P's rights, which for the OS are the rights of the user. Examples are browser extensions, plugins of editors and development environments, macros in office documents, modules of web servers and game mods. Slides 17-19 give three examples from history, with increasing protection.

### Slide 17 · Example: browser plugin

![Lecture 23, page 17](L23_p17.webp "50% 1400x648")

**Figure.** The picture of Slide 16 with a browser: a "Browser plugin" goes from the Internet into a red box "Firefox", which runs on "libraries", on "OS", on "Resources".

**Expansion.** Old browser plugins, written for Netscape's NPAPI interface (1995) and used by Flash, Java, Silverlight and media players, were native code that the browser loaded into its own process. A bug in a plugin, or a malicious plugin, had all the rights of the browser and therefore of the user, and for years plugins were the main way in for *drive-by downloads*, malware installed just by visiting a web page. Browsers first moved plugins into separate processes, then sandboxed them, and finally removed them: Chrome dropped NPAPI in 2015 and Firefox in 2017, keeping only Flash until its end in 2020. Today's browser *extensions* are JavaScript with declared permissions, confined by the browser.

### Slide 18 · Example: Java applet

![Lecture 23, page 18](L23_p18.webp "50% 1400x765")

**Figure.** The same picture with a "Java applet": inside the red box "Firefox" there is now a box "Java VM", and the downloaded puzzle piece goes into it.

**Expansion.** A **Java applet** was a program downloaded from a web page and run by the browser's Java plugin (from 1995). Unlike a native plugin it ran inside a Java VM, in the **sandbox**: by default an unsigned applet could not read or write local files, start programs, or connect to hosts other than the one it came from. The mechanisms of Slides 20-43 grew out of this sandbox. Its TCB was large: in 2012-2013 attackers found a series of bugs in the Java platform (type confusion, flaws in reflection and in the library classes) that let applets escape the sandbox, and exploit kits used them on a large scale. Browsers then blocked Java by default; Oracle deprecated applets in Java 9 (2017) and removed the browser plugin in Java 11 (2018).

### Slide 19 · Example: JavaCard smartcard

![Lecture 23, page 19](L23_p19.webp "50% 1400x777")

**Figure.** A cloud "mobile phone network". An arrow "code download", with a puzzle piece and a speech bubble "controlled by digital signatures on code", goes to red boxes "applet 1", "applet 2", …, "applet n", which run on a teal bar "Java Card VM & APIs" above a green bar "smartcard hardware". Below the arrow, a picture of a SIM card.

**Expansion.** **Java Card** is a small version of Java for smart cards: SIM cards, bank cards, electronic passports. A card can host several *applets* from different parties (the mobile operator, a bank, a transport company), and new ones can be loaded after the card has been issued; for SIM cards even over the air, through the mobile network.

- Loading is controlled by digital signatures: following the GlobalPlatform standard, the card accepts new code only if it is authenticated with the keys of the card issuer or of a party the issuer has authorised.
- Once installed, applets are separated by the **applet firewall** of the Java Card VM: an applet cannot access the objects of another applet, except those that the other one explicitly shares.
- Both protections are part of the TCB. In 2013 Karsten Nohl showed that some SIM cards authenticated over-the-air updates with single DES, whose 56-bit key he could recover, so that he could sign and install his own applet, and that on some cards the Java Card implementation let a malicious applet escape its sandbox and reach the card's other secrets.

### Slide 20 · Sandboxing with code-based access control

> Language platforms such as Java and .NET provide code-based access control
>
> - this treats different parts of a program differently
> - on top of the user-based access control of the OS
>
> Ingredients for this access control, as for any form of access control
>
> 1. permissions
> 2. components (aka protection domains)
>    - in traditional OS access control, this is the user ID
> 3. policies
>    - which gives permissions to components, ie. *who* is allowed to do *what*

**Expansion.** In **code-based access control** the subject that holds permissions is a piece of *code*, not a user.

- The OS asks "*which user* is running this process?". The Java or .NET platform also asks "*which code* is asking?": the same user can run a trusted library with many rights and a downloaded plugin with almost none, in the same process.
- *On top of* the OS: for the OS the VM is just a process, so the checks of the VM can only restrict further. A component that the policy allows to write a file still fails if the user cannot write it.
- The three ingredients are those of Slide 5, with **protection domains** in place of user IDs: a protection domain groups the classes that have the same origin and the same signers, and therefore the same permissions (Slides 21-22).
- Java introduced this model in Java 2 (JDK 1.2, 1998), and .NET had its own version, **Code Access Security**, from its first release (2002). Neither is used any more: .NET Core never supported Code Access Security, and Java deprecated its Security Manager in Java 17 (2021) and disabled it for good in Java 24 (2025). Isolation is now done mostly with processes, containers and WebAssembly runtimes, but the ideas of the next slides, stack walking in particular, remain the classic example of access control inside a program.

### Slide 21 · Code-based access control in Java

> Example configuration file that expresses a policy

\`\`\`
grant
 codebase "http://www.di.uniroma1.it/ds", signedBy "FPP",
 { permission
    java.io.FilePermission "/home/ds/parisi","read";
 };

grant
 codebase "file:/.*"
 { permission
    java.io.FilePermission "/home/ds/parisi","write";
 }
\`\`\`

**Figure.** On the right, the label "protection domains" with two arrows: one points at the URL of the first \`codebase\`, the other at the second \`codebase\`.

**Code analysis.** A **policy file**, in the syntax of Java's default policy implementation: for instance the JDK's \`java.policy\` file, or a file given with \`-Djava.security.policy=...\`.

- *What it says.* Each \`grant\` entry describes a protection domain and the permissions it gets. In the first, code downloaded from \`http://www.di.uniroma1.it/ds\` **and** signed by the key with alias \`FPP\` in the keystore may read \`/home/ds/parisi\`. In the second, code loaded from the local file system may write it.
- *Protection domains.* \`codebase\`, where the code comes from, and \`signedBy\`, who signed it, are the evidence of Slide 22: they identify the domain, which is why the arrows point at them. A class gets the permissions of every entry it matches, and to match the first entry it must come from that site *and* be signed by FPP.
- *Least privilege.* Everything that is not granted is forbidden, and each permission is narrow, one action on one path: compare it with \`AllPermission\` in Lecture 10, Slide 17. Lecture 21, Slide 3, lists a correct policy file among the conditions for Java's security guarantees.
- *Slips.*
  - The second entry ends with \`}\` instead of \`};\`: the syntax closes every entry with a semicolon, as the first entry does, so the parser would report an error.
  - \`"file:/.*"\` looks like a regular expression, which the policy language does not use. A \`codebase\` ending in \`/*\` matches the classes and JAR files of one directory, one ending in \`/-\` a whole subtree, so all local code is \`"file:/-"\`.
  - A \`FilePermission\` for \`/home/ds/parisi\` covers that path only: the files in the directory are \`/home/ds/parisi/*\`, the whole subtree \`/home/ds/parisi/-\`.
  - The documentation spells the keyword \`codeBase\`, but the parser ignores case, so \`codebase\` works.

### Slide 22 · Protection domains

> - Protection domains based on evidence
>   1. Where did it come from?
>      - where on the local file system (hard disk) or where on the internet
>   2. Was it digitally signed and if so by who?
>      - using a standard PKI
> - When loading a component, the Virtual Machine (VM) consults the security policy and remembers the permissions

**Expansion.**

- *Evidence* is the term of .NET's Code Access Security for the facts that the runtime collects about code before deciding its rights: where it came from (zone, site, URL), who published and signed it, its hash. Java uses the two facts on the slide, combined in a \`CodeSource\` object: the URL of the code and the certificates of its signers.
- *Origin*: code from the local disk may be trusted more than code from the Internet, and code from one site more than code from another.
- *Signature*: it identifies the author of the code, through a certificate issued within a **PKI** (*Public Key Infrastructure*, where certification authorities vouch that a public key belongs to an identity), and guarantees that the code was not modified after signing. It says nothing about whether the code is safe, only whom to trust and whom to blame.
- *When loading*: the class loader assigns each class to a \`ProtectionDomain\`, its code source together with its permissions, when it defines the class. Afterwards, a check only has to look up the domain of each class on the call stack (Slide 30).

### Slide 23 · Permissions

> - Permissions represent a right to perform some actions. Examples:
>   - \`FilePermission(name, mode)\`
>   - \`NetworkPermission\`
>   - \`WindowPermission\`
> - Permissions have a set semantics, so one permission can be a superset of another one.
>   - E.g. \`FilePermission("*", "read")\` includes \`FilePermission("some_file.txt", "read")\`
> - Developers can define new custom permissions.

**Expansion.**

- In Java a permission is an object of a subclass of \`java.security.Permission\`, with a *target* and, for some kinds, *actions*: \`new FilePermission("/tmp/log.txt", "read,write")\`. The real classes include \`FilePermission\`, \`SocketPermission\` (hosts and ports, with actions such as \`connect\` and \`listen\`), \`PropertyPermission\`, \`RuntimePermission\` (for instance \`exitVM\` and \`createClassLoader\`) and \`AWTPermission\`, which covers windows; the slide's \`NetworkPermission\` and \`WindowPermission\` are generic names.
- *Set semantics*: a permission stands for a set of allowed actions, and \`p.implies(q)\` tests whether the set of \`p\` contains that of \`q\`. For files, \`*\` means all the files of a directory and \`-\` all the files of a subtree, so \`FilePermission("*", "read")\` covers every file of the current directory and implies the permission to read \`some_file.txt\` there. \`AllPermission\` implies every permission.
- *Custom permissions*: an application can define its own, usually by extending \`BasicPermission\` (permissions identified by a name), for instance a permission to approve payments, and check it like the built-in ones.

### Slides 24-25 · Complication: methods calls

![Lecture 23, page 24](L23_p24.webp "50% 1400x954")

![Lecture 23, page 25](L23_p25.webp "50% 1400x1027")

The code in the two boxes of page 25, transcribed from the slide image:

\`\`\`java
package trusted;
class Good {
    void m1 ()
     { ....
       System.delete file; }

}
\`\`\`

\`\`\`java
package evil;
class Bad {
  Good g;

  void f1 () { System.delete file; }

  void f2()
     { g.m1(); }
}
\`\`\`

**Figure (pages 24-25).** Page 24 has no title. It shows two boxes, the class \`Good\` of package \`trusted\`, with an angel, and the class \`Bad\` of package \`evil\`, with a devil, above a box "Virtual Machine" with a policeman and, under it, a hard disk. Both classes try to delete a file. A dotted arrow goes from \`Good\`'s \`System.delete\` through the policeman to the disk, with two green ticks; the one from \`Bad\`'s \`System.delete\` stops at the policeman, with two red crosses. Page 25, titled "Complication: methods calls", adds to \`Bad\` the field \`Good g;\` and the method \`f2()\`, which calls \`g.m1()\`. A dotted arrow goes from that call to \`Good\`, and another from \`Good\`'s \`System.delete\` through the policeman down to the disk; the policeman has a question mark over it, and a speech bubble asks "Should the file be deleted ?".

**Code analysis.** Pseudo-Java: \`System.delete file;\` stands for "delete a file" (in real Java, \`new File(name).delete()\` or \`Files.delete(path)\`), and \`....\` for other code. On the slide, \`void f1 () { System.delete file; }\` wraps onto two lines; page 24 shows the same classes without \`Good g;\` and \`f2\`.

- *Page 24*: the policy gives the right to delete files to the domain of package \`trusted\` and not to that of \`evil\`, so the VM allows the deletion in \`Good.m1\` and refuses the one in \`Bad.f1\`. This is the code-based access control of Slides 20-23.
- *Page 25*: \`Bad.f2\` asks \`Good\` to delete the file on its behalf. The code that executes \`System.delete\` belongs to \`Good\`, which has the permission, but the request comes from \`Bad\`, which does not. If the VM looked only at the code that performs the operation, untrusted code could do anything that some trusted method does for it. This is the **confused deputy** problem, named by Norm Hardy (1988): a program with authority is tricked into using it for someone who lacks it. Slide 26 lists the possible answers.

### Slide 26 · Complication: method calls

> There are different possibilities here
>
> 1. allow action if top frame on the stack has permission
> 2. only allow action if all frames on the stack have permission
> 3. ....
>
> *Pros? Cons?*
>
> 1. is very dangerous: a class may accidentally expose dangerous functionality
> 2. is very restrictive: a class may want to, and need to, expose some dangerous functionality, but in a controlled way
>
> More flexible solution: stackwalking aka stack inspection

**Expansion.** The options applied to Slide 25 (on the slide, "top frame" and "all frames" are underlined):

1. *Top frame only*: the VM checks only the method that performs the operation, \`Good.m1\`, which has the permission, so the file is deleted. Every trusted method that does something dangerous becomes a service for untrusted code, whether its author meant it or not: the confused deputy.
2. *All frames*: the VM checks every method on the call stack, \`Good.m1\` and \`Bad.f2\`; \`Bad\` lacks the permission, so the deletion is refused. This is safe, but then trusted code can never offer a dangerous operation to untrusted code, not even a carefully checked one such as "delete one of *your own* temporary files" (Slide 27).
3. The \`....\` stands for the solution of the next slides. **Stack walking** checks all frames by default, but lets trusted code declare that it takes responsibility for its callers (Slide 34). It is as safe as option 2 where nobody does so, and as flexible as option 1 where a trusted method explicitly allows it.

### Slide 27 · Exposing dangerous functionality, (in)securely

\`\`\`java
Class Good{
  public void unsafeMethod(File f){
     delete f; } // Could be abused by evil caller
  public void safeMethod(File f) {
        .... // lots of checks on f;
     if all checks are passed, then delete f;}
          // Cannot be abused, assuming checks are bullet-proof
  public void anotherSafeMethod(){
     delete "/tmp/bla"; }
          // Cannot be abused, as filename is fixed.
          //  Assuming this file is not important..
}
\`\`\`

(On the slide the quotes around \`/tmp/bla\` are typographic; in real code they are \`"\`.)

**Code analysis.** Pseudo-Java, with \`Class\` written with a capital C, \`delete f;\` for deleting a file and a condition written in English. It shows three ways in which trusted code can offer deletion to its callers.

- *\`unsafeMethod\`* deletes whatever file it receives. If untrusted code can call it, and the VM checks only the top frame, the untrusted code can delete any file the trusted class may delete.
- *\`safeMethod\`* checks its argument first, for instance that the file is in the caller's own temporary directory, and deletes only if the checks pass. It is safe if the checks are right ("bullet-proof"), and only then: checks on file names are notoriously hard to get right, because of \`..\`, symbolic links and the many ways of writing the same path (Lecture 5, Slides 23-24).
- *\`anotherSafeMethod\`* deletes a fixed file, so the caller decides only *when* that happens. Even this can matter, for instance if another program relies on the file, as the last comment admits.

The question is how the VM can let untrusted callers use \`safeMethod\` and \`anotherSafeMethod\` while refusing \`unsafeMethod\`. Slide 28 tries visibility; Slide 39 gives the answer with stack walking.

### Slide 28 · Using visibility to control access?

\`\`\`java
Class Good{
  private void unsafeMethod(File f){
     delete f; } // Could be abused by evil caller
  public void safeMethod(File f) {
        .... // lots of checks on f;
     if all checks are passed, then delete f;}
          // Cannot be abused, assuming checks are bullet-proof
  public void anotherSafeMethod(){
     delete "/tmp/bla"; }
          // Cannot be abused, as filename is fixed.
          //  Assuming this file is not important..
}
\`\`\`

(On the slide the quotes around \`/tmp/bla\` are typographic; in real code they are \`"\`.)

> Making the unsafe method *invisible* to untrusted code helps, but is error-prone.. Some public method may call this private method and indirectly expose access to it
>
> Hence: stackwalking

**Figure.** The text is in a yellow callout on the right, which hides the end of two lines of code ("evil caller" and "te f;}").

**Code analysis.** The class of Slide 27, with \`unsafeMethod\` now \`private\`.

- Untrusted code can no longer call \`unsafeMethod\` directly. Visibility is checked by the compiler and, more importantly, by the VM, so not even hand-written bytecode can call a private method of another class.
- But visibility protects the method, not what the method does. Any public method of \`Good\` that calls \`unsafeMethod\` with an argument coming from its caller reopens the hole, and in a large class it is easy to miss one, today or in a later version. Visibility is also all or nothing: a method can be called by everybody or by nobody outside its class (or package), with no way to say "only by code with the right permission".
- Visibility can also be bypassed: reflection can call private methods with \`setAccessible(true)\` (Lecture 21, Slides 11-12) unless the sandbox forbids it, and before Java 11 the compiler turned the private members used by inner classes into package-visible accessor methods (Lecture 21, Slide 16).

Hence stack walking, which ties the check to the permissions of the callers rather than to the names of the methods.

## Stack walking (pages 29-43)

### Slide 29 · Stack walking

> - Every resource access or sensitive operation protected by a demandPermission(P) call for an appropriate permission P
>   - no access without asking permission!
> - The algorithm for granting permission is based on *stack inspection* aka *stack walking*
>
> Stack inspection first implemented in Netscape 4.0, then adopted by Internet Explorer, Java, .NET

**Expansion.**

- Every sensitive operation of the platform library starts with a check. In Java, for instance, the constructor of \`FileInputStream\` calls \`SecurityManager.checkRead(name)\`, which calls \`AccessController.checkPermission(new FilePermission(name, "read"))\`: the slide's \`demandPermission(P)\`, a name that comes from .NET's \`Demand\`. The checks are written once, in the trusted library, and untrusted code cannot skip them, because it can reach files only through that library (Slide 15).
- **Stack inspection** decides by looking at the call stack of the current thread: the chain of method calls that led to the check, each belonging to a class and therefore to a protection domain.
- *History*: Netscape Communicator 4.0 (1997) used stack inspection for signed applets and scripts, with calls such as \`netscape.security.PrivilegeManager.enablePrivilege\`; Microsoft's Internet Explorer 4.0 had a similar model in its Java VM; Java adopted it in Java 2 (1998) with \`AccessController\`, and .NET in its Code Access Security. Dan Wallach and Edward Felten described it formally in "Understanding Java Stack Inspection" (IEEE Symposium on Security and Privacy, 1998). Lecture 21, Slide 2, lists "sandboxing based on stackwalking" among the security features of the Java platform.

### Slide 30 · Components and permissions in VM memory

![Lecture 23, page 30](L23_p30.webp "50% 1330x1022")

**Figure.** Inside a frame, three components, each linked to an ellipse with its permissions: "Component 2" to "Permissions of component 2", "Component 1" to "Permissions of component 1", and "System Component" to "all Permissions".

**Expansion.** This is the run-time result of Slide 22: when the VM loads a component, it stores with it the permissions that the policy grants. In Java each class points to its \`ProtectionDomain\`, which holds the code source and the permissions. The classes of the platform itself, loaded by the bootstrap class loader, belong to the *system domain*, which has all permissions. They must be trusted, because they are the ones that perform dangerous operations, such as opening files, on everyone's behalf: they are part of the TCB, and the checks of the next slides decide when they may act.

### Slide 31 · Threads and protection domains (diagram)

![Lecture 23, page 31](L23_p31.webp "50% 1400x936")

**Figure.** The slide has no title. A frame "Process" contains three coloured regions, labelled "Protection domains": a green one with the components C1, C2 and C3, an orange one with C4 and C5, and a yellow one with C6, C7 and C8. A green curve labelled "Thread" enters from the left through C3, goes up to C2, crosses to C7 in the yellow domain and ends in C5 in the orange one.

**Expansion.** Two independent divisions. The code is divided into **protection domains**, according to its origin and signers; the execution is divided into **threads**. A thread is not confined to one domain: every method call can take it into the code of another domain, so at any moment its call stack holds frames of several domains. Here the thread started in C3, which called C2, which called C7, which called C5: the stack of Slide 32. Stack walking must decide which domains' rights count when the thread, while running C5, asks for a resource.

### Slide 32 · Stack walking: basic concepts

> Suppose thread T tries to access a resource
>
> Basic algorithm:
>
> access is allowed iff *all* components on the call stack have the right to access the resource
>
> ie
>
> - rights of a thread is the *intersection* of rights of all outstanding method calls
>
> Stack for thread T: C5 called by C7 called by C2 and C3

![Lecture 23, page 32](L23_p32.webp "17% 309x820")

**Figure.** The call stack of thread T, top first: C5 (orange), C7 (yellow), then C2 and C3 together in one green block.

**Expansion.** The basic algorithm is option 2 of Slide 26.

- *Iff* means "if and only if".
- If R(orange), R(yellow) and R(green) are the permissions of the three domains on the stack, the thread may do exactly what is in R(orange) ∩ R(yellow) ∩ R(green): the **intersection**. C2 and C3 belong to the same domain, so that domain counts once.
- *Outstanding* method calls are those that have started and not yet returned, that is the frames currently on the stack. When C5 returns, the thread's rights no longer depend on it.
- The rule rules out the confused deputy of Slide 25: \`Bad.f2\` is on the stack below \`Good.m1\`, so the deletion fails. It also makes the rights of a thread depend on the whole chain of calls, which is the price discussed on Slide 33.

### Slide 33 · Stack walking

> Basic algorithm is *too restrictive* in some cases
>
> E.g.
>
> - allowing an untrusted component to delete some specific files
> - giving a partially trusted component the right to open specially marked windows (eg. security pop-ups) without giving it the right to open arbitrary windows
> - giving an app the right to phone certain phone numbers (eg. only domestic ones, or only ones in the mobile’s phonebook)

**Expansion.** In all three examples a less trusted component should get a *controlled* part of a dangerous right, through trusted code that checks the details:

- deleting only some files, for instance its own temporary files, through a trusted method that checks the name;
- opening only specially marked windows: windows opened by Java applets carried a warning banner, so that an applet could not imitate a password dialog of the system (a permission was needed to open a window without it);
- calling only some numbers: phone malware has made money by calling or texting premium-rate numbers.

With the basic algorithm the untrusted component is on the stack, so the checks of the trusted code are useless: the operation is refused anyway. Hence the modifiers of Slide 34.

### Slide 34 · Stack walk modifiers

> - Enable_permission(P):
>   - means: don’t check my callers for this permission, I take full responsibility
>   - This is essential to allow *controlled* access to resources for less trusted code
> - Disable_permission(P):
>   - means: don’t grant me this permission, I don’t need it
>   - This allows applying the *principle of real privilege* (ie. only give or ask the privileges *really* needed, and *only when* they are really needed)

**Expansion.**

- **Enable permission** is how trusted code says "I take responsibility": the stack walk stops at its frame, and the callers below it are not checked (Slide 38). The method must then check its callers' requests itself (Slide 39). In Java this is \`AccessController.doPrivileged(action)\`, which runs \`action\` with all the permissions of the calling class (since Java 8 a variant asserts only a listed subset); in .NET it was \`Assert()\`, in Netscape \`enablePrivilege\`.
- **Disable permission** goes the other way: a method gives up a permission that it has, for itself and for the code it calls (Slide 37). .NET had \`Deny()\` and \`PermitOnly()\`. Java has no disable, but gets the same effect by running code inside \`doPrivileged\` with a restricted \`AccessControlContext\`: the walk then also checks that context, so the code can use at most its permissions.
- The "*principle of real privilege*" is the principle of least privilege (Lecture 10, Slides 15-19), as the explanation in brackets shows: rights only where they are needed, and only for as long as they are needed.

### Slides 35-37 · Stack walk modifiers: examples

> (35) Will DemandPermission(P1) succeed ?
>
> DemandPermission(P1) fails because PD1 does not have Permission P1
>
> (36) Will DemandPermission(P1) succeed ?
>
> DemandPermission(P1) succeeds
>
> (37) Will DemandPermission(P2) succeed ?
>
> DemandPermission(P2) fails

![Lecture 23, page 35](L23_p35.webp "50% 1400x385")

![Lecture 23, page 36](L23_p36.webp "50% 1400x436")

![Lecture 23, page 37](L23_p37.webp "50% 1400x451")

**Figure (pages 35-37).** Three protection domains in a row, joined by lines labelled "calls": PD1 calls PD2, which calls PD3, which calls \`demandPermission(P1)\` (on page 37, \`demandPermission(P2)\`). Under each domain an ellipse lists its permissions: PD1 has P4 and P2, PD2 has P1 and P2, PD3 has P1, P2 and P3. Page 36 adds "EnablePermission(P1)" above PD2; page 37 adds "DisablePermission(P2)" above the domains, between PD1 and PD2.

**Expansion.** The algorithm of Slide 38 applied to the three cases. The walk starts from PD3, at the top of the stack, and goes down.

- *Page 35, no modifiers*: PD3 has P1, PD2 has P1, PD1 does not, so the demand fails. Equivalently, the thread's rights are {P4, P2} ∩ {P1, P2} ∩ {P1, P2, P3} = {P2}, without P1.
- *Page 36, PD2 enables P1*: PD3 has P1; PD2 has P1 and has enabled it, so the walk stops there and the demand succeeds without looking at PD1. PD2 vouches for the request, and is responsible for having checked what PD1 asked it to do. Enabling works only for a permission the domain has: had PD1 called EnablePermission(P1), the walk would still fail at PD1, because the test "lacks the permission" comes first.
- *Page 37, P2 disabled*: all three domains have P2, so without the modifier the demand would succeed. Whichever of PD1 and PD2 disabled it, the walk reaches that frame and throws an exception. A domain disables a permission when it calls code that should not use it, a plugin for instance, even if that code's own domain has it.

### Slide 38 · Stack walking: algorithm

> On creating new thread:
>
> new thread inherit access control context of creating thread
>
> DemandPermission(P) algorithm:
>
> 1. for each caller on the stack, from top to bottom: if the caller
>    - a) lacks Permission P: throw exception
>    - b) has disabled Permission P: throw exception
>    - c) has enabled Permission P: return
> 2. check inherited access control context

**Expansion.**

- *From top to bottom*: from the method that made the demand down to the first method of the thread. The order of the tests matters: (a) comes before (c), so a caller cannot enable a permission it lacks, and an enable covers only the callers below it.
- *Return* means success: a frame that has the permission and has enabled it vouches for everything below it.
- *Step 2*: if the walk reaches the bottom of the stack without stopping, the check continues with the **inherited access control context**: the domains that were on the stack of the parent thread when it created this thread. Without this step, untrusted code could escape the check by starting a new thread that runs trusted code on its behalf: the new thread's stack would contain only trusted frames. In Java, the constructor of \`Thread\` saves \`AccessController.getContext()\` in the new thread for this purpose.
- Java's \`AccessController.checkPermission\` works this way, with \`doPrivileged\` frames in the role of enabled permissions. It does not test the frames one by one: it collects the distinct protection domains on the stack down to the first privileged frame, and checks each domain once, with the same result.

### Slide 39 · Using stack walking to restrict access to functionality

\`\`\`java
Class Good{
   public void unsafeMethod(File f){
      delete f; }
   public void safeMethod(File f) {
      ... // lots of checks on f;
      enablePermission (FileDeletionPermission);
      delete f;}
   public void anotherSafeMethod(){
      enablePermission (FileDeletionPermission);
      delete "/tmp/bla"; }
}
\`\`\`

(On the slide the quotes around \`/tmp/bla\` are typographic; in real code they are \`"\`.)

> *“I take full responsibility for my callers”*

**Figure.** The sentence is in a yellow callout on the right, which points at the \`enablePermission\` of \`safeMethod\`.

**Code analysis.** The class of Slide 27, now protected with stack walking.

- *\`unsafeMethod\`* enables nothing. When untrusted code calls it, the walk reaches the untrusted caller, which lacks the permission, and the deletion fails; when trusted code calls it, it works. The method is no longer dangerous, without any change to its visibility.
- *\`safeMethod\`* checks its argument and then enables the permission, so the walk stops at \`Good\`: an untrusted caller can delete files, but only those that pass the checks. \`Good\` takes "full responsibility" for its callers.
- *\`anotherSafeMethod\`* enables the permission to delete its fixed file for any caller.
- *In real Java* \`FileDeletionPermission\` would be \`new FilePermission(path, "delete")\`, and the enable is a \`doPrivileged\` call around the operation:

\`\`\`java
public void safeMethod(File f) {
    // lots of checks on f
    AccessController.doPrivileged((PrivilegedAction<Boolean>) () -> f.delete());
}
\`\`\`

The privilege ends when the action returns, so it cannot be left enabled by mistake.

### Slide 40 · Typical programming pattern

> The typical programming pattern in privileged components, esp. in public methods accessible by untrusted code:

\`\`\`java
public methodExposingScaryFunctionality (A a, B b){
   ....; do security checks on arguments a and b
   enable privileges (P1,P2);
   do the dangerous stuff that needs these privileges;
   disable privileges;
   .... }
\`\`\`

> in keeping with the principle of least privilege

**Code analysis.** Pseudo-code of the pattern (the method also lacks a return type):

1. *Check the arguments first*, while the method still runs without extra privileges: after the enable, the method acts with its own rights on data that comes from untrusted code.
2. *Enable only the privileges needed*, here P1 and P2, not all those of the domain.
3. *Do only the dangerous operation* in the privileged part, and keep that part as short as possible.
4. *Disable* the privileges as soon as it is done, so that the rest of the method, and everything it calls, runs without them.

This is least privilege in scope and in time ("minimize attack surface in time", Lecture 10, Slide 30). In Java, steps 2-4 are a single \`doPrivileged\` call whose action is the privileged part; since Java 8 the call can list the permissions to enable.

### Slides 41-42 · Spot the security flaw? / TOCTOU attack (Time of Check, Time of Use)

\`\`\`java
Class Good{
  public void m1 (String filename) {
       lot of checks on filename;
       enablePermission (FileDeletionPermission);
       delete(filename);}
   public void m2( byte[] filename){
       lot of checks on filename;
       enablePermission (FileDeletionPermission);
       delete(filename);}
}
\`\`\`

> (42) m1 is secure, because Strings are immutable
>
> m2 is insecure, because byte arrays are mutable: an attacker could change the value of filename after the checks, in a multi-threaded execution

**Figure (page 42).** The answers are in two yellow callouts on the right, which point at the declarations of \`m1\` and \`m2\`.

**Code analysis.** Page 41 asks the question; page 42 adds the answers and the title. On page 42 the second \`enablePermission (FileDeletionPermission)\` has no semicolon, where the pointer of a callout reaches the line.

- *The flaw*: \`m2\` receives a reference to a byte array that the caller still holds. Between the checks (*time of check*) and \`delete\` (*time of use*), another thread of the attacker can overwrite the array, for instance replacing a harmless name that passed the checks with the name of an important file. The deletion runs with the permission that \`Good\` enabled, so it succeeds. This is a **TOCTOU** race (Lecture 11, Slide 19), here inside a single program.
- *Why \`m1\` is safe*: a \`String\` cannot change after it is created (Lecture 22, Slides 14-17), so the name that was checked is the name that is used. Lecture 19, Slides 40-41, made the same comparison between an array and a string.
- *The fix*: copy mutable input before checking it, and from then on use only the copy, for instance \`byte[] name = filename.clone();\`, or convert it at once into a \`String\`. The copy must be the first thing the method does: a copy made after the checks has the same problem.

### Slide 43 · Programming language platform vs OS

> Note the similarity between
>
> - methods which enable some permissions
> - Linux \`setuid root\` programs or Windows Local System Services which can be started by any user, but then run in admin mode
> - OS systems calls invoked from a user program
>
> All are trusted services that elevate the privileges of their clients
>
> - hopefully in a secure way...
> - if not: privilege elevation attacks
>
> In any code review, such code obviously requires extra attention!

**Expansion.** Three versions of one mechanism: trusted code that runs with more rights than whoever calls it.

- A Java method that enables a permission (Slide 39) runs with its own domain's rights on behalf of less trusted callers.
- A **setuid root** program on Linux, such as \`passwd\` or \`sudo\`, can be started by any user but runs as root; a Windows service running as LocalSystem (Slide 9) serves requests from ordinary users.
- A **system call** is the kernel doing, with all its rights, what a user process asked.

In each case the caller chooses the inputs, so a bug in the checks gives the caller the rights of the privileged code: a **privilege elevation** (or escalation) attack. Two examples gave root to any local user on Linux: Baron Samedit, a heap overflow in \`sudo\` (CVE-2021-3156, 2021), and PwnKit, in the setuid program \`pkexec\` (CVE-2021-4034, 2022). This code is part of the TCB of the compartmentalisation, so in a code review it comes first: every input from the less privileged side must be validated before the privileged operation.

## Hardware-based sandboxing (pages 44-47)

### Slide 44 · Sandboxing in unsafe languages

> - Unsafe languages cannot provide sandboxing at language level
> - An application written in an unsafe language could still use OS sandboxing by splitting the code across different processes (as e.g. Chrome does)
> - An alternative approach: use sandboxing support provided by underlying hardware
> - Additional possible benefit: drastically reducing the size of TCB by keeping OS outside the TCB for executing security-sensitive code
>   - Less flexible than eg. Java sandboxing, but more secure by having a smaller TCB:
>     - the "platform", incl. VM and OS, no longer in the TCB

**Expansion.**

- In C or C++ any component can read and write all the memory of its process, so the language cannot separate components (Slide 14).
- *OS sandboxing* puts components in different processes with fewer rights (Slides 12-13), at the cost of slower communication between them and a more complex design. A third option is *software fault isolation* (Slide 5): the compiler adds checks that confine a module's memory accesses. WebAssembly runtimes work this way, and Firefox uses them (with the RLBox framework) to isolate some of its libraries written in C.
- *Hardware support*: the processor enforces the boundary of a protected region (Slides 45-47). Since the CPU does the enforcing, not the OS, the protection can hold even against the OS, which then leaves the TCB of the protected code. Lecture 2, Slide 14, lists Intel SGX among the countermeasures at the hardware level.
- *Less flexible*: the hardware offers a few fixed boundaries, not a policy language with fine-grained permissions and stack walking. *More secure*: the TCB is the processor plus the protected code, instead of an OS kernel or a VM with millions of lines.

### Slide 45 · Secure enclaves

> - Enclaves isolates part of the code together with its data
>   - Code outside the enclave cannot access the enclave's data
>   - Code outside the enclave can only jump to valid entry points for the code in the enclave
> - Less flexible than stack walking:
>   - Code in the enclave cannot inspect the stack as the basis for security decisions
>   - Not such a rich collection of permissions, and programmer cannot define his own permissions
> - More secure, because
>   - OS & Java VM (Virtual Machine) are not in the TCB
>   - Also some protection against physical attacks is possible

**Expansion.**

- An **enclave** is a part of a process's memory, holding code and data, that the processor protects. Code outside cannot read or modify it, whatever its privilege level, and can enter it only at the declared entry points, so it cannot jump into the middle of a function and skip its checks, as a code-reuse attack would.
- *Less flexible*: the protection is a single boundary, inside or outside, with no permissions and no stack walking: the enclave must check by itself who is calling and what is being asked.
- *More secure*: the OS and the Java VM are outside the TCB, so a compromised kernel cannot read the enclave's secrets.
- *Physical attacks*: with SGX, enclave memory is encrypted and integrity-protected whenever it leaves the processor, so someone who probes the memory bus or reads the memory chips (a cold-boot attack) sees only ciphertext.
- Side channels remain the weak point: attacks such as Foreshadow (2018), Plundervolt (2019) and SGAxe (2020) extracted secrets from SGX enclaves through flaws of the processor itself.

### Slide 46 · Enclaves using Intel SGX

> Intel SGX provides hardware support for enclaves
>
> - protecting confidentiality & integrity of enclave’s code & data
> - providing a form of Trusted Execution Environment (TEE)
>
> This not only protects the enclave from the rest of the program, but also from the underlying Operating System!
>
> - Hence example use cases include
>   - Running your code on cloud service you don’t fully trust: cloud provider cannot read your data or reverse-engineer your code
>   - DRM (Digital Rights Management): decrypting video content on user’s device without user getting access to keys
> - Some concerns about Intel’s business model & level of control: will only code signed by Intel be allowed to run in enclaves?

**Expansion.**

- **Intel SGX** (*Software Guard Extensions*) appeared with the Skylake processors (2015). Enclave pages live in a reserved, encrypted area of memory, and the processor allows access to them only to code running inside the enclave.
- A **TEE** (*Trusted Execution Environment*) is an execution environment that guarantees the confidentiality and integrity of the code and data in it. Other TEEs are ARM TrustZone, which splits the processor into a "secure world" and a "normal world", and the confidential virtual machines of AMD SEV-SNP and Intel TDX, which protect a whole virtual machine from the cloud provider's hypervisor.
- *Attestation*: an enclave can obtain from the processor a signed report of its own code (a hash of it), which a remote party checks before sending it any secret. This is how a customer knows that the cloud runs the expected code; the provider's OS and hypervisor are outside the TCB, and the customer has to trust only Intel and their own code.
- *DRM*: SGX was required to play Ultra HD Blu-ray discs on PCs, so when Intel dropped SGX from its 11th- and 12th-generation desktop processors (2021-2022), PCs built on them could no longer play those discs. SGX remains on Intel's server processors.
- *Intel's control*: at first an enclave could run in production only if its signing key had been approved by Intel, which made Intel the gatekeeper of what runs in enclaves. Later processors (with *Flexible Launch Control*) let the owner of the platform decide.

### Slide 47 · Execution-aware memory protection

> A more light-weight approach to get secure enclaves
>
> - access control based on the value of the program counter, so that some memory region can only be accessed by a specific part of the program code
> - This provides similar encapsulation boundary inside process as SGX
>   - Eg. crypto keys can be made only accessible from the module with the encryption code, and the possible impact of a buffer overflow elsewhere in the code is then reduced
> - But now the OS may be in the TCB
>
> [Google, US patent 9395993 B2, July 2016]
>
> [Koeberl et al., TrustLite: A security architecture for tiny embedded devices, *European Conference on Computer Systems*. ACM, 2014]

**Expansion.**

- Small embedded processors (microcontrollers) have no virtual memory, only a *memory protection unit* (MPU) that says which regions of memory can be read, written or executed. Execution-aware protection adds one condition: a region is accessible only while the **program counter**, the address of the instruction being executed, is inside a given region of code. Data then belongs to code, not to a process.
- *Example*: the region with the key can be read only by the instructions of the encryption module. A buffer overflow elsewhere can still corrupt other data, but any attempt to read the key from other code is refused by the hardware.
- *TrustLite* (Patrick Koeberl, Steffen Schulz, Ahmad-Reza Sadeghi and Vijay Varadharajan, EuroSys 2014) builds such an *execution-aware MPU* for tiny embedded devices. Sancus (Job Noorman and others, USENIX Security 2013) is a similar research design, and ARM's TrustZone for Cortex-M processors is a commercial one.
- The patent on the slide, US 9,395,993 B2, "Execution-aware memory protection", granted in July 2016, belongs to Intel, not to Google, and its inventors are Koeberl and Schulz of TrustLite; the slide presumably names Google Patents, where it can be read.
- *The OS in the TCB*: the protection rules are configured by some software. If that is the OS, as with an ordinary MPU, a compromised OS can change them, and the OS is back in the TCB; TrustLite avoids this with a secure loader that sets the rules at boot, before the OS runs.

## Attacker models and recap (pages 48-50)

### Slide 48 · Different attacker models for software

> 1. I/O attacker
> 2. Malicious code attacker inside the application
>    - Java sandbox & SGX protect against this
> 3. The platform level attacker inside the platform ‘under’ the application
>    - Intel SGX also protects against this
>
> In all cases, the application itself *still* has to ensure it exposes only the right functionality, correctly & securely (eg. with all input validation in place)

![Lecture 23, page 48](L23_p48_1.webp "50% 954x233")

![Lecture 23, page 48 (2)](L23_p48_2.webp "31% 553x293")

![Lecture 23, page 48 (3)](L23_p48_3.webp "30% 544x354")

**Figure.** Next to each attacker, a small picture with a devil's face. (1) The devil sends "malicious input" to an "application" box and gets back "observable output" (two red arrows). (2) Inside an "application" box, a "malicious component" with the devil exchanges red arrows with another component. (3) The devil sits in an "OS" box under the "application" box, and a red arrow goes up from the OS into the application.

**Expansion.** The three attackers, from the weakest position to the strongest:

1. The **I/O attacker** can only send inputs and observe outputs. It is the attacker of most of the course: buffer overflows, format strings, injections (Lectures 3-9). The defences are input validation and safe languages.
2. The **malicious code attacker** has code running inside the application: a plugin, a library from a compromised package, a downloaded applet. The defences are language-level sandboxing (Slides 14-43), or enclaves that keep secrets away from the rest of the application.
3. The **platform-level attacker** controls what the application runs on, the OS or the hypervisor: a compromised kernel, or a cloud provider. Only hardware protection such as SGX helps, since everything above the hardware can be manipulated.

The last sentence states the limit of every sandbox: it limits the damage a component can do, but a trusted component, an enclave or a method that enables a permission, is still exposed to the I/O attacker through its interface, so it must still validate its inputs and be free of bugs.

### Slides 49-50 · Recap

> (49)
>
> - Conventional OS access control
> - Language-level sandboxing in safe languages
>   - eg Java sandboxing using stackwalking
>   - Java VM in the TCB
> - Hardware-supported enclaves in unsafe languages
>   - eg Intel SGX enclaves
>   - underlying OS possibly not in the TCB
>
> (50)
>
> - Language-based sandboxing is a way to do access control within a application: *different access right for different parts of code*
>   - This reduces the TCB for some functionality
>   - This may allows us to limit code review to small part of the code
>   - This allows us to run code from many sources on the same VM and don’t trust all of them equally
> - Hardware-based sandboxing can also achieve this also for unsafe programming languages
>   - This has much smaller TCB: OS and VM are no longer in the TCB
>   - But less expressive & less flexible
>     - no stackwalking or rich set of permissions

**Figure (page 49).** Two braces group the bullets: the first bullet is followed by a brace with "access control *of* applications and *between* applications"; the other two are spanned by a tall brace with "access control *within* an application".

**Expansion.** The lecture in one table:

| Mechanism | Separates | Enforced by | TCB | Flexibility |
| --- | --- | --- | --- | --- |
| OS access control | processes (users) | OS kernel | the whole OS | coarse: one set of rights per process |
| Language-level sandboxing | components in one process | VM, with stack walking | VM, platform libraries and OS | fine: permissions, policies, enable and disable |
| Hardware enclaves | code and data inside a process | processor | processor and enclave code | one boundary, no permissions |

- *Reduces the TCB for some functionality*: a security-sensitive function depends only on its own component and on the enforcement mechanism, not on all the code in the process.
- *Limits code review*: reviewers can concentrate on the code that enables privileges and on the interfaces of trusted components (Slide 43), since untrusted code can do no harm whatever it contains.
- *Code from many sources*: one VM can run components of different origins with different rights, as the policy says.
- In practice the mechanisms are combined. In Chrome, JavaScript is confined by the language, which has no pointers; since bugs in the JavaScript engine break that confinement, each renderer is also confined by the OS (Slide 13).
`;export{e as default};