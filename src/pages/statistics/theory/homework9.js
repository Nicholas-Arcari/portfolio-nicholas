// src/pages/statistics/theory/homework9.js
// La teoria dietro all'Homework #9: il processo di Poisson (le tre
// definizioni e la loro equivalenza, la simulazione, la legge esponenziale
// degli interarrivi e l'assenza di memoria, la legge Gamma dei tempi di
// arrivo, i conteggi e l'uniformita' condizionata, i test, la sovrapposizione
// e il diradamento, il traffico vero del laboratorio), la parte 1.B
// (Cauchy-Schwarz con tre dimostrazioni, la normalizzazione di r, Hölder con
// Young, il vettore duale e l'attacco peggiore a un rivelatore lineare) e la
// regressione con una parabola (le equazioni normali, R^2 e la sua scomposizione, quando
// coincide con r^2, il test F e i gradi piu' alti, il calcolo numerico).
// Poi la scaletta per presentarlo e le domande probabili, in inglese e in
// italiano. I numeri citati sono quelli della pagina dell'homework con i
// valori iniziali (lambda = 2, T = 100, R = 2.000, seme 2026; NSL-KDD in
// logaritmo).

const en = {
  intro: [
    'This page collects the theory behind Homework #9, so that it can be studied and explained at the desk: the Poisson process, its simulation, the laws of the interarrival and arrival times with their proofs, the tests, superposition and thinning, and real traffic; the Cauchy-Schwarz inequality with three proofs, the normalization of r and Hölder\'s generalization; then least squares with a parabola, R², when it equals r², the F test and how to compute it without losing digits. Some of it repeats the homework page on purpose.',
    'Section 1 is the theory, section 2 an outline for presenting the homework in about five minutes, section 3 the likely questions, with short answers that stay closed: try first, then open them. The sections start closed under the summary below; a click on a title, or the index, opens one. The numbers are those of the homework page with its initial values: λ = 2, T = 100 s, R = 2,000, seed 2026, and the log bytes of NSL-KDD.',
  ],
  summary: [
    'Poisson process of rate λ: independent stationary increments with N(t) ~ Poisson(λt); equivalently rare single arrivals with probability λh in a short interval; equivalently independent Exp(λ) gaps.',
    'Gaps: P(X > t) = P(N(t) = 0) = e^(-λt), and the independence of the increments makes them independent: mean 1/λ, coefficient of variation 1, no memory. On the page: 189 arrivals in 100 s, mean gap 0.526, KS p = 0.745.',
    'Arrival times: {T_k ≤ t} = {N(t) ≥ k} gives T_k ~ Gamma(k, λ), mean k/λ, variance k/λ²; also by convolution and by generating functions. Given N(T) = n the arrivals are n sorted uniform times.',
    'Tests: exact Kolmogorov-Smirnov, Ljung-Box, χ² and the index of dispersion, Lilliefors when the rate is estimated. One false rejection in 7 tests is no surprise (T_5, p = 0.026; Bonferroni 0.182).',
    'Superposition of independent Poisson streams is Poisson with the sum of the rates; random thinning keeps two independent Poisson streams; one packet every n does not (cv 1/√n). Many independent sparse streams merged tend to Poisson (Palm-Khintchine).',
    'Real arrivals of the laboratory are not Poisson: benign hosts cv 2.29-2.80 (pauses and timeouts), merged 1.09 while all are active but 2.48 overall (the rate falls as hosts end), nmap -T4 in bursts (6.59), nmap -T1 on a 15-second clock (0.71).',
    'Cauchy-Schwarz: |x·y| ≤ ‖x‖ ‖y‖, equal iff x and y are proportional (by the discriminant, by the projection, by Lagrange\'s identity). On centred vectors it gives |r| ≤ 1, and 1 - r² is the normalized squared area of the triangles of the points. Hölder, |x·y| ≤ ‖x‖_p ‖y‖_q, follows from Young\'s inequality; its case of equality, the dual vector, is the worst move against a linear detector, which lowers the score by ε ‖w‖_q.',
    'Parabola: minimise Σ (y - a - bx - cx²)², unique when x has three distinct values. R² = corr(y, ŷ)² ≥ r², not symmetric in X and Y; R² = r² + (1 - r²)ρ² with ρ the partial correlation of y and x² given x, so R² = r² exactly when ĉ = 0. NSL-KDD: r² = 0.299, R² = 0.531.',
  ],
  sections: [
    { id: 'th-theory', level: 0, title: '1. Theory' },
    {
      id: 'th-definitions',
      level: 1,
      title: '1.1 The Poisson process and its three definitions',
      blocks: [
        'A counting process N(t) counts the events in (0, t]: N(0) = 0, integer values, never decreasing. The arrival times T_1 < T_2 < ... are its jumps and the interarrival times, the gaps, are X_1 = T_1 and X_i = T_i - T_(i-1). The Poisson process of rate λ has three classical definitions:',
        { formula: 'A. independent, stationary increments and N(t) ~ Poisson(λt)\nB. independent, stationary increments, P(N(h) = 1) = λh + o(h), P(N(h) ≥ 2) = o(h)\nC. X_1, X_2, ... independent, each Exp(λ);  T_n = X_1 + ... + X_n,  N(t) = max { n : T_n ≤ t }' },
        'A gives B by expanding e^(-λh). B gives A through the forward equations: conditioning on the last instant, P_n(t + h) = P_n(t)(1 - λh) + P_(n-1)(t) λh + o(h), so P_n\' = -λ P_n + λ P_(n-1) with P_0(0) = 1, solved by induction: P_n(t) = e^(-λt)(λt)^n/n!. A gives C by the theorem on the gaps (1.3), C gives A by the duality with the arrival times (1.4).',
      ],
    },
    {
      id: 'th-simulation',
      level: 1,
      title: '1.2 Simulating it',
      blocks: [
        'Inversion: if U is uniform on (0, 1) and F is a continuous distribution function, F^(-1)(U) has law F. For the exponential F^(-1)(u) = -ln(1 - u)/λ, and 1 - U is uniform too, so X = -ln(U)/λ. The arrivals are the running sums of the gaps until they pass T.',
        'By the count: draw N(T) ~ Poisson(λT) (by inversion, searching from the mode), then place N(T) uniform times on (0, T] and sort them. It is exact because of the conditional uniformity of 1.5.',
        'By a grid: steps dt = p/λ, each with an arrival with probability p; the count is Bin(λT/p, p), the gap dt times a geometric number of steps, G = ceil(ln U/ln(1 - p)). As p → 0 the grid becomes the process.',
        'On the page the three ways give counts with variance/mean 1.002, 1.000 and 1.006 over 2,000 repetitions, and the χ² test does not tell them from Poisson(200) (p = 0.784, 0.194, 0.545).',
      ],
    },
    {
      id: 'th-gaps',
      level: 1,
      title: '1.3 The gaps: Exp(λ) and the lack of memory',
      blocks: [
        'Theorem: the gaps are independent and Exp(λ). Proof: P(X_1 > t) = P(N(t) = 0) = e^(-λt). Given X_1 = s, X_2 > t means no arrival in (s, s + t], an increment independent of the past and distributed as N(t): P(X_2 > t | X_1 = s) = e^(-λt) whatever s is. So for every X_n (rigorously, by the strong Markov property at T_n).',
        { formula: 'P(X > t) = e^(-λt),  f(x) = λ e^(-λx),  E[X] = 1/λ,  Var[X] = 1/λ²,  cv = 1,  median = ln 2/λ\nP(X > s + t | X > s) = P(X > t)   (lack of memory)' },
        'The exponential is the only continuous law without memory: g(t) = P(X > t) must satisfy g(s + t) = g(s) g(t), and the only monotone solutions are e^(-λt) (Cauchy). Lack of memory of the gaps and independence of the increments are the same property.',
        'On the page: 189 gaps with mean 0.526 (1/λ = 0.5) and cv 0.985; KS distance 0.0486, exact p = 0.745; Ljung-Box over 10 lags p = 0.755. The curves of the lack of memory for s = 0, 1/(2λ), 1/λ and 2/λ lie on the same exponential, noisier as fewer gaps remain.',
      ],
    },
    {
      id: 'th-arrivals',
      level: 1,
      title: '1.4 The arrival times: Gamma(k, λ)',
      blocks: [
        'Theorem: T_k ~ Gamma(k, λ), density λ^k t^(k-1) e^(-λt)/(k - 1)!, mean k/λ, variance k/λ² (Erlang\'s law). Three proofs:',
        { list: [
          'Duality: {T_k ≤ t} = {N(t) ≥ k}, so P(T_k ≤ t) = 1 - Σ_(j<k) e^(-λt)(λt)^j/j!; the derivative telescopes to λ e^(-λt)(λt)^(k-1)/(k-1)!.',
          'Convolution and induction: the density of T_k + X_(k+1) is ∫_0^t λ^k s^(k-1) e^(-λs)/(k-1)! · λ e^(-λ(t-s)) ds = λ^(k+1) t^k e^(-λt)/k!.',
          'Generating functions: E[e^(uX)] = λ/(λ - u), so E[e^(uT_k)] = (λ/(λ - u))^k, the generating function of Gamma(k, λ). For large k the central limit theorem makes T_k nearly normal.',
        ] },
        'The joint density of the first n arrivals is λ^n e^(-λ t_n) on 0 < t_1 < ... < t_n (the change of variables from the gaps has Jacobian 1): it depends only on the last time.',
        'On the page T_5 has mean 2.488 (2.5) and variance 1.266 (1.25). KS rejects for k = 5 (p = 0.026) although the law is true: with 7 tests at 5% at least one false rejection has a chance of about 30%, and Bonferroni (0.026 × 7 = 0.182) does not reject the family.',
      ],
    },
    {
      id: 'th-counts',
      level: 1,
      title: '1.5 The counts, conditional uniformity and the tests',
      blocks: [
        'From C to A: P(N(t) = n) = P(T_n ≤ t) - P(T_(n+1) ≤ t) = e^(-λt)(λt)^n/n!. Mean and variance are both λt, so the index of dispersion variance/mean is 1: counts more regular than Poisson (under-dispersed) are as suspicious as counts in bursts (over-dispersed).',
        'Conditional uniformity: given N(T) = n, the joint density of the arrivals is λ^n e^(-λT)/P(N(T) = n) = n!/T^n on 0 < t_1 < ... < t_n < T, the density of n sorted uniforms. A Poisson process puts no arrival in a privileged place.',
        { formula: 'Kolmogorov-Smirnov: D = sup |F_n(x) - F(x)|, exact law for every n (Durbin\'s matrix), limit P(√n D > x) → 2 Σ (-1)^(k-1) e^(-2k²x²)\nχ² of Pearson: Σ (O - E)²/E on classes with E ≥ 5, df = classes - 1\ndispersion (Fisher): Σ (N_j - N̄)²/N̄ ~ χ²_(R-1) under Poisson, two-sided\nLjung-Box: Q = n(n + 2) Σ_(h≤H) r_h²/(n - h) ~ χ²_H under independence' },
        'When the rate is estimated from the same data, D comes out smaller and Kolmogorov\'s law is too lenient: Lilliefors (1969) tabulated the law of D with the parameter estimated, which for the exponential does not depend on λ; the page simulates it with 999 samples, so its smallest p-value is 0.001.',
        'On the page: index of dispersion 1.022 (p = 0.485), χ² = 60.8 on 69 df (p = 0.749); the arrivals divided by T against the uniform law: D = 0.069, p = 0.307.',
      ],
    },
    {
      id: 'th-superposition',
      level: 1,
      title: '1.6 Superposition, thinning and the law of rare events',
      blocks: [
        'Superposition: two independent Poisson processes of rates λ_1 and λ_2 add up to one of rate λ_1 + λ_2, and each arrival comes from the second with probability λ_2/(λ_1 + λ_2) (the minimum of two independent exponentials). Thinning: keeping each arrival with probability p, independently, gives two independent Poisson processes of rates pλ and (1 - p)λ; the proof is the factorisation of the joint law of the two counts.',
        'Independence is the whole theorem: keeping one arrival every n gives gaps Gamma(n, λ) with cv 1/√n, and kept and left counts that move together. On the page, with p = 1/4: random thinning cv 0.954, correlation of the counts 0.005; one every 4 cv 0.510 (1/√4 = 0.5), correlation 0.994.',
        'The law of rare events (Poisson, 1837): Bin(n, p) → Poisson(np) as p → 0, with d_TV ≤ p (1 - e^(-np)) (Barbour and Hall, 1984). Palm (1943) and Khintchine (1955): the superposition of many independent sparse streams, with any law of their gaps, tends to a Poisson process. This is why aggregated traffic is often close to Poisson while each source is not.',
      ],
    },
    {
      id: 'th-lab',
      level: 1,
      title: '1.7 Real arrivals: the laboratory of the thesis',
      blocks: [
        'The thesis captured, with Zeek, twenty benign hosts contacting web servers (a pause of 10 to 50 ms between contacts, 1 s timeout, one destination in five nonexistent) and nmap with the templates -T4 and -T1. None is Poisson, and the tests say why:',
        { list: [
          'Benign hosts: cv 2.29 to 2.80; no gap below 10 ms, 10 to 20 per host of about a second (timeouts): too few short gaps, too many long ones.',
          'The twenty merged: cv 1.089 while all are active (Palm-Khintchine), 2.48 overall because the hosts end one after another and the rate falls.',
          'nmap -T4: bursts, 93.2% of the gaps below a tenth of the mean, cv 6.59. nmap -T1: a 15-second clock (47 of 80 gaps are 15 s, 13 are 30 s), cv 0.71.',
        ] },
        'Lilliefors rejects every stream (p = 0.001, the smallest the simulation allows). A slow scanner hides its rate but not its clock: a test of the gaps sees regularity where a threshold on the rate sees nothing. Paxson and Floyd (1995): user sessions close to Poisson, the packets inside them in bursts.',
      ],
    },
    {
      id: 'th-cauchy',
      level: 1,
      title: '1.8 The Cauchy-Schwarz inequality: three proofs',
      blocks: [
        'For x and y in R^n, |x·y| ≤ ‖x‖ ‖y‖, with equality exactly when x and y are proportional (one is a multiple of the other). The same holds in every space with an inner product: for random variables with E[XY] as the product it reads Cov(X, Y)² ≤ Var(X) Var(Y).',
        { formula: '1. discriminant:  q(t) = ‖x - t y‖² = ‖y‖² t² - 2 (x·y) t + ‖x‖² ≥ 0 for every t\n   so Δ/4 = (x·y)² - ‖x‖² ‖y‖² ≤ 0\n2. projection:  t* = x·y/‖y‖²,  z = x - t* y ⊥ y,  ‖x‖² = (x·y)²/‖y‖² + ‖z‖²\n3. Lagrange:  ‖x‖² ‖y‖² - (x·y)² = Σ_(i<j) (x_i y_j - x_j y_i)²' },
        'The discriminant is Schwarz\'s idea (1888): a parabola that never goes below zero has at most one root, and it touches zero exactly when x = t* y. The projection is least squares through the origin: t* is the slope of x on y and ‖z‖² = q(t*) the residual sum of squares. Lagrange\'s identity (1773) measures how far the inequality is from equality: a sum of squared 2 × 2 minors, for n = 2 the squared area of the parallelogram of x and y.',
        'On the page, the log bytes sent and received of NSL-KDD as two vectors of 22,544 coordinates: x·y = 81,217.9 ≤ ‖x‖ ‖y‖ = 102,213, a ratio cos θ = 0.7946 (θ = 37.4°).',
      ],
    },
    {
      id: 'th-normalization',
      level: 1,
      title: '1.9 The normalization of r',
      blocks: [
        'Centring makes r a cosine: with u = x - x̄ and v = y - ȳ, r = u·v/(‖u‖ ‖v‖), so |r| ≤ 1 by Cauchy-Schwarz, and |r| = 1 exactly when v = t u with t ≠ 0, that is when the points lie on a line. Without centring the ratio is the cosine of the raw vectors: 0.7946 on the bytes of NSL-KDD, where r = 0.5464, because the common positive mean makes the raw vectors look aligned.',
        { formula: 'r = u·v/(‖u‖ ‖v‖) = cos θ\nSSE of the line = S_yy (1 - r²) = ‖z‖²   (proof 2)\n1 - r² = Σ_(i<j<k) (2 A_ijk)²/(n S_xx S_yy)\n   (Cauchy-Binet; A_ijk: the triangle of the points i, j, k)\nn independent normal pairs:  (1 + r)/2 ~ Beta(n/2 - 1, n/2 - 1)\n   E[r] = 0,  Var(r) = 1/(n - 1)' },
        'The triangles: Lagrange on the centred vectors writes S_xx S_yy - S_xy² as a sum over the pairs of points with the centroid, Cauchy-Binet on the matrix [1, x, y] as a sum over the triples. So 1 - r² is the total squared area of the triangles, normalized, and r = ±1 exactly when every triangle is flat. Anscombe\'s quartet has 165 triangles per set: 1 - r² = 0.333458 for set I, and both identities hold in exact arithmetic on all four sets, whose clouds look nothing alike.',
        'The bound says nothing about how large r gets by chance. For n independent normal pairs (Fisher, 1915) the density of r is proportional to (1 - r²)^((n - 4)/2): uniform on (-1, 1) for n = 4, where P(|r| ≥ 0.5) = 0.5, concentrated near 0 for n = 30, where P(|r| ≥ 0.5) = 0.0049. The page simulates 2,000 samples of each size, and KS does not reject the exact law (n = 4: D = 0.019, p = 0.457).',
      ],
    },
    {
      id: 'th-holder',
      level: 1,
      title: '1.10 Hölder\'s inequality and the worst attack',
      blocks: [
        'For 1 ≤ p ≤ ∞ and the conjugate q, 1/p + 1/q = 1: |x·y| ≤ Σ |x_i y_i| ≤ ‖x‖_p ‖y‖_q (Rogers, 1888; Hölder, 1889), and p = q = 2 is Cauchy-Schwarz. The proof goes through Young\'s inequality for two numbers, a b ≤ a^p/p + b^q/q, equal iff a^p = b^q: by the concavity of the logarithm (Jensen with the weights 1/p and 1/q), or by areas, since the region under s = t^(p-1) up to a and the region at its left up to b cover the rectangle [0, a] × [0, b]. Applied to a = |x_i|/‖x‖_p and b = |y_i|/‖y‖_q and summed, the right side is 1/p + 1/q = 1.',
        { formula: 'a b ≤ a^p/p + b^q/q   (Young; equality iff b = a^(p-1))\n|x·y| ≤ ‖x‖_p ‖y‖_q,   equality for y*_i = sign(x_i) |x_i|^(p-1)/‖x‖_p^(p-1)\n‖x‖_p = max { x·y : ‖y‖_q ≤ 1 }   (the dual norm)\n‖x + y‖_p ≤ ‖x‖_p + ‖y‖_p   (Minkowski, 1896)\nM_p = (Σ |x_i|^p/n)^(1/p) never decreases in p   (Lyapunov, 1901)' },
        'Consequences: Minkowski follows from the duality, since the maximum of a sum is at most the sum of the maxima; Lyapunov compares moments, (E|X|^p)^(1/p) ≤ (E|X|^r)^(1/r) for p < r, which is Hölder for |X|^p and 1; and log ‖x‖_(1/θ) is convex in θ, so the ratio |x·y|/(‖x‖_p ‖y‖_q) has a single peak as a function of θ = 1/p. On the bytes of NSL-KDD it is 0.3703 at p = 1, 0.7946 at p = 2 (the peak is close by) and 0.2949 at p = ∞; for the partner y = x^(p0 - 1) it touches 1 at p = p0.',
        'Security: a linear detector raises an alarm when s(z) = b + w·z > 0. An attacker who may change the features by δ with ‖δ‖_p ≤ ε lowers s by at most ε ‖w‖_q, by Hölder, and the dual vector reaches that bound; for p = ∞ it moves every feature by ε against the sign of its weight, the fast gradient sign method (Goodfellow, Shlens and Szegedy, 2015). ‖w‖_1 grows with the number of features: on NSL-KDD the detector on 2 columns detects 10,669 of 12,833 attacks with 1,127 false alarms, the one on 14 columns 10,929 with 955, but with ε = 0.5 standard deviations per column the worst ℓ^∞ move undoes 90.6% of the detections of the second (‖w‖_1 = 1.151) and 14.2% of the first. In ℓ^2 the fourteen columns lose 14.8%.',
      ],
    },
    {
      id: 'th-parabola',
      level: 1,
      title: '1.11 Least squares with a parabola',
      blocks: [
        'Minimise F(a, b, c) = Σ (y_i - a - b x_i - c x_i²)². Setting the gradient to zero gives the normal equations X\'X β = X\'y with X = [1, x, x²]. The Hessian 2 X\'X is positive definite iff x has at least three distinct values: v\'X\'Xv = Σ (v_0 + v_1 x_i + v_2 x_i²)² vanishes only if a polynomial of degree ≤ 2 has all the x_i as roots. With two distinct values (Anscombe IV) infinitely many parabolas fit equally well.',
        { formula: 'X\'X β = X\'y:   [n Σx Σx²; Σx Σx² Σx³; Σx² Σx³ Σx⁴] (a, b, c)\' = (Σy, Σxy, Σx²y)\'\nF(β) = F(β*) + (β - β*)\' X\'X (β - β*)      (completing the square: β* is the unique minimum)\northogonal polynomials p_0 = 1, p_1 = x - x̄, p_2 = x² minus its projection:  F = SSE + Σ_k |p_k|² (γ_k - α_k)²' },
        'In the orthogonal basis each coefficient is minimised on its own: α_1 is the slope of the line and α_2 is what the parabola adds. On NSL-KDD in logarithms the parabola is y = 0.162 + 1.742 x - 0.309 x², opening downwards with the vertex at x = 2.82; c = -0.309 ± 0.003, t = -105.7.',
        'Two parabolas, y on x and x on y, do not share their R² as the two lines share r²: on NSL-KDD 0.531 and 0.299.',
      ],
    },
    {
      id: 'th-determination',
      level: 1,
      title: '1.12 R² for the parabola: what changes',
      blocks: [
        'With an intercept SST = SSR + SSE, because the residuals are orthogonal to every column of X: R² = SSR/SST = 1 - SSE/SST. The same orthogonality gives Σ (y - ȳ)(ŷ - ȳ) = SSR, so R² = corr(y, ŷ)²: a squared correlation, but between y and the fitted values, the multiple correlation of y with (x, x²).',
        { list: [
          'It is not corr(X, Y)²: only for the line is ŷ a linear function of x.',
          'It is never smaller than r²: the line is the parabola with c = 0. More coefficients never explain less, even noise: hence the F test and the adjusted R².',
          'It is not symmetric in X and Y (1.11).',
          'It is unchanged by changes of units of x and y: the span of 1, x, x² does not change.',
          'It measures a family of curves, not the strength of a relation: Y = X² on -3, ..., 3 has r = 0 and R² = 1.',
          'Without the intercept the decomposition fails, and the uncentred "R²" is another number.',
        ] },
      ],
    },
    {
      id: 'th-equality',
      level: 1,
      title: '1.13 When R² equals r²',
      blocks: [
        'Let e be the residuals of y on (1, x) and w those of x² on (1, x). The parabola projects y on span(1, x, w) = span(1, x) ⊕ span(w), so SSE_parabola = SSE_line - (e·w)²/|w|² and',
        { formula: 'R² - r² = (e·w)²/(|w|² SST) = (1 - r²) ρ²,   ρ = corr(e, w) = partial correlation of y and x² given x\nĉ = (e·w)/|w|²,   e·w = Σ e_i x_i²\nR² = r²  <=>  ρ = 0  <=>  ĉ = 0  <=>  the residuals of the line are uncorrelated with x²' },
        'When it happens: points on a line (e = 0); x with two distinct values (w = 0); residuals orthogonal to x² by coincidence or construction. Never by chance with real data: under H0 the excess has mean about (1 - r²)/(n - 2). With x symmetric, a symmetric U adds nothing to the slope: there the line is blindest.',
        'On the page the identity holds in exact arithmetic on every dataset (9 of 10; Anscombe IV is singular). Anscombe II: r² = 0.666, R² = 0.9999995. Galton: r² = 0.2105, R² = 0.2144, ρ = 0.071. Simulated with c = 0: R² - r² = 0.0003.',
      ],
    },
    {
      id: 'th-inference',
      level: 1,
      title: '1.14 The F test, adjusted R² and higher degrees',
      blocks: [
        'Is the parabola better, or does R² grow only by one coefficient? Under H0: c = 0 with normal errors,',
        { formula: 'F = (SSE_line - SSE_parabola) / (SSE_parabola/(n - 3)) ~ F(1, n - 3),   F = t² of ĉ\nadjusted R² = 1 - (1 - R²)(n - 1)/(n - p - 1)      (Ezekiel, 1930)\nAIC = n ln(SSE/n) + 2(p + 1),   BIC = n ln(SSE/n) + (p + 1) ln n' },
        'NSL-KDD: F = 11,182, p = 1.4 × 10^-1974 (computed in logarithms, the number itself underflows). Galton: F = 4.64, p = 0.031, significant at 5% for 0.004 of explained variance: statistical, not practical significance. Anscombe II: p = 1.9 × 10^-24 with 11 points.',
        'Higher degrees: R² never decreases, and degree n - 1 interpolates n distinct points. On NSL-KDD R² goes from 0.299 to 0.646 at degree 10 and BIC still prefers the highest: with 22,544 points every curvature is significant, and the oscillating polynomial shows that significance is not a model.',
      ],
    },
    {
      id: 'th-numerics',
      level: 1,
      title: '1.15 Computing it: conditioning and exact arithmetic',
      blocks: [
        'κ(X\'X) = κ(X)², and the relative error of a computed solution can reach κ times the unit roundoff 1.1 × 10^-16. When x is far from 0 the columns 1, x, x² are nearly parallel. Remedies: centre and scale x; solve by Householder QR, whose error depends on κ(X), not its square (Golub, 1965); or use orthogonal polynomials (Forsythe, 1957).',
        'Anscombe II with an offset added to x: κ(X\'X) goes from 9.1 × 10^5 to 1.4 × 10^30 at 10^4, where the normal equations keep 4 digits of R²; at 10^6 they return 0.666, the r² of the line. Raw QR fails at 10^8; QR on the centred and scaled x (κ = 7.34) gives the nearest double at every offset.',
        'Exact check: the data are fractions m/10^k; with BigInt the normal equations are solved by Cramer\'s rule on integers, and both identities, corr(y, ŷ)² = R² and R² = r² + (1 - r²)ρ², hold exactly; the R² of the page is the double nearest to the exact one.',
      ],
    },
    {
      id: 'th-outline',
      level: 0,
      title: '2. Presentation outline (about 5 minutes)',
      blocks: [
        {
          outline: [
            { time: '0:00', title: 'The assignment', text: 'Simulate a Poisson process, compare the empirical laws of arrival and interarrival times with the theoretical ones and prove them; prove Cauchy-Schwarz and Hölder; redo the regression with a parabola and discuss when R² equals r².' },
            { time: '0:30', title: 'Definitions and simulation', text: 'Three equivalent definitions and three simulations that follow them: gaps by inversion, count plus uniform times, a Bernoulli grid. Same counts, variance/mean 1.00.' },
            { time: '1:00', title: 'Gaps and arrival times', text: 'P(X > t) = P(N(t) = 0) = e^(-λt), lack of memory; {T_k ≤ t} = {N(t) ≥ k} gives Gamma(k, λ). KS p = 0.745; T_5 rejected at 0.026, Bonferroni 0.182.' },
            { time: '1:40', title: 'Counts, superposition, thinning', text: 'Poisson counts (dispersion 1.02), conditional uniformity; superposition and random thinning keep Poisson, one every n does not (cv 0.51, correlation 0.994).' },
            { time: '2:10', title: 'Real traffic', text: 'Benign hosts cv 2.5, merged 1.09 while all are active but 2.48 overall; nmap -T4 bursts, -T1 a 15 s clock. A gap test catches a slow scanner.' },
            { time: '2:40', title: 'Cauchy-Schwarz and Hölder', text: 'Three proofs; |r| ≤ 1, with 1 - r² as the squared areas of the triangles (exact on Anscombe); r by chance, uniform for n = 4. Hölder by Young and its dual vector: the worst attack lowers the score by ε ‖w‖_q, and undoes 90.6% of the detections of 14 columns at ε = 0.5.' },
            { time: '3:30', title: 'The parabola and R²', text: 'Normal equations, completing the square, orthogonal polynomials; R² = corr(y, ŷ)² ≥ r², not symmetric. NSL-KDD: 0.299 against 0.531.' },
            { time: '4:10', title: 'When R² = r², and conclusion', text: 'R² = r² + (1 - r²)ρ²: equal iff ĉ = 0; proof by projections, exact check on every dataset. F test, higher degrees, conditioning. 84 of 84 checks.' },
          ],
        },
        { note: 'Numbers to remember: 189 arrivals, mean gap 0.526, KS p 0.745; T_5 p 0.026, Bonferroni 0.182; dispersion 1.022; one every 4: cv 0.510, correlation 0.994; lab cv 2.29-2.80, merged 1.089 and 2.48, -T4 6.59, -T1 0.71; cosine 0.795 against r 0.546; P(|r| ≥ 0.5) 0.5 for n = 4, 0.0049 for n = 30; Hölder\'s ratio 0.370, 0.795, 0.295 at p = 1, 2, ∞; at ε = 0.5, 90.6% (ℓ^∞, 14 columns) against 14.2% (2 columns); NSL-KDD r² 0.299, R² 0.531, ρ -0.576; Galton F p 0.031.' },
      ],
    },
    {
      id: 'th-questions',
      level: 0,
      title: '3. Likely questions',
      blocks: [
        {
          qa: [
            { q: 'Prove that the interarrival times are exponential.', a: 'P(X_1 > t) = P(N(t) = 0) = e^(-λt). Given X_1 = s, X_2 > t means no arrival in (s, s + t], an increment independent of the past with the law of N(t): the probability is e^(-λt) whatever s is, so X_2 is independent of X_1 and Exp(λ); the same for every gap.' },
            { q: 'What is the law of the k-th arrival time, and why?', a: 'Gamma(k, λ), the Erlang law: T_k ≤ t exactly when N(t) ≥ k, so P(T_k ≤ t) = 1 - Σ_(j<k) e^(-λt)(λt)^j/j!, whose derivative is λ^k t^(k-1) e^(-λt)/(k - 1)!. Equivalently T_k is a sum of k independent Exp(λ), by convolution or generating functions. Mean k/λ, variance k/λ².' },
            { q: 'How did you simulate the process?', a: 'Three ways: gaps -ln(U)/λ by inversion; a Poisson count by inversion and then uniform sorted times (exact by conditional uniformity); a Bernoulli grid with steps p/λ, skipping the empty steps with a geometric number. Their counts agree: variance/mean 1.002, 1.000, 1.006.' },
            { q: 'How do you compare the empirical and theoretical distributions?', a: 'With the Kolmogorov-Smirnov distance D between the empirical and the theoretical distribution function, whose law is known exactly for every n (Durbin\'s matrix): on the page D = 0.049 with 189 gaps, p = 0.745. Graphically with histograms, distribution functions and quantile plots; for the counts the χ² test and the index of dispersion.' },
            { q: 'One of your tests rejected a true hypothesis. Is that a problem?', a: 'No: at 5% a true hypothesis is rejected once in twenty. T_5 gave p = 0.026 among 7 tests; the chance of at least one rejection is about 30%. Bonferroni corrects the family, 0.026 × 7 = 0.182. Similarly 58 of 1,000 KS tests on the merged streams rejected, 5.8%.' },
            { q: 'Why Lilliefors and not KS on the real data?', a: 'Because the rate is estimated from the same data: the fitted exponential is closer to the data, D is smaller, and Kolmogorov\'s law gives p-values too large. Lilliefors\' law accounts for the estimate; for the exponential it does not depend on λ, and the page simulates it.' },
            { q: 'Is network traffic Poisson?', a: 'Not at the level of connections of one host: in the laboratory the cv is 2.3 to 2.8 for benign hosts and the scanner is either bursty (-T4, 6.59) or periodic (-T1, 0.71). Many independent sources merged get close (1.09 while all twenty are active), but a changing rate breaks it again. Paxson and Floyd: sessions near Poisson, packets bursty.' },
            { q: 'What are superposition and thinning, and why do they matter in security?', a: 'Independent Poisson streams add up to a Poisson stream with the sum of the rates, so an attack shows up as a higher rate; random independent sampling keeps Poisson streams, deterministic 1-in-n sampling does not (gaps Gamma(n, λ)).' },
            { q: 'Prove the Cauchy-Schwarz inequality.', a: 'For y ≠ 0, q(t) = ‖x - t y‖² = ‖y‖² t² - 2 (x·y) t + ‖x‖² is never negative, so its discriminant is not positive: (x·y)² ≤ ‖x‖² ‖y‖². Equality iff q has a root, that is x = t y. Alternatively project x on the line of y and use Pythagoras, or Lagrange\'s identity ‖x‖² ‖y‖² - (x·y)² = Σ_(i<j) (x_i y_j - x_j y_i)².' },
            { q: 'Why is |r| ≤ 1, and when is it 1?', a: 'r is the cosine of the angle between the centred vectors x - x̄ and y - ȳ, so Cauchy-Schwarz bounds it by 1, and |r| = 1 iff they are proportional, that is the points lie on a line that is not horizontal. 1 - r² = SSE/S_yy, and by Cauchy-Binet it is the normalized sum of the squared areas of the triangles of the points: zero iff all are flat.' },
            { q: 'State and prove Hölder\'s inequality.', a: 'For 1/p + 1/q = 1, Σ |x_i y_i| ≤ ‖x‖_p ‖y‖_q. Young\'s inequality a b ≤ a^p/p + b^q/q, from the concavity of the logarithm, applied to |x_i|/‖x‖_p and |y_i|/‖y‖_q and summed gives at most 1/p + 1/q = 1. Equality iff |y_i|^q is proportional to |x_i|^p and the signs of x_i y_i agree.' },
            { q: 'What does Hölder have to do with security?', a: 'A linear detector alarms when b + w·z > 0. A move δ with ‖δ‖_p ≤ ε changes the score by at most ε ‖w‖_q (Hölder), and the dual vector reaches it; for p = ∞ it is the fast gradient sign method. ‖w‖_1 grows with the number of features: the detector on 14 columns, better on clean data, loses 90.6% of its detections at ε = 0.5, the one on 2 columns 14.2%.' },
            { q: 'How is R² defined for the parabola, and what changes from the line?', a: 'R² = 1 - SSE/SST = SSR/SST = corr(y, ŷ)². It is no longer corr(X, Y)², it is never smaller than r², it is not symmetric in X and Y, and it measures how well the family of parabolas fits, not the strength of a relation.' },
            { q: 'When is R² equal to r²?', a: 'When x has at least three distinct values, exactly when ĉ = 0, that is when the residuals of the line are uncorrelated with x²; in general R² = r² + (1 - r²)ρ² with ρ the partial correlation of y and x² given x. Also trivially when x takes two values, and when the points lie on a line.' },
            { q: 'R² went up. Is the parabola really better?', a: 'Test H0: c = 0 with F = (SSE_line - SSE_parabola)/(SSE_parabola/(n - 3)) ~ F(1, n - 3), the square of the t of ĉ. Compare also adjusted R², AIC and BIC. Galton: F = 4.64, p = 0.031, significant but only 0.004 of variance: large samples make tiny effects significant.' },
            { q: 'Why not just solve the normal equations?', a: 'Because κ(X\'X) = κ(X)²: with x far from 0 the columns are nearly parallel and digits are lost. Anscombe II shifted by 10^4: the normal equations keep 4 digits of R², at 10^6 they return the r² of the line. QR on centred and scaled x keeps them all.' },
            { q: 'How did you check the numbers?', a: '84 checks against independent references: the laboratory read again in Python from the conn.log files, the simulations against a Python port of the generator, the laws against SciPy and mpmath, the inequalities against exact fractions, NumPy, SciPy\'s beta and mpmath, the parabolas against NumPy and exact fractions.' },
          ],
        },
      ],
    },
  ],
};

const it = {
  intro: [
    `Questa pagina raccoglie la teoria dietro all'Homework #9, per studiarla e spiegarla alla cattedra: il processo di Poisson, la sua simulazione, le leggi dei tempi di interarrivo e di arrivo con le loro dimostrazioni, i test, la sovrapposizione e il diradamento, il traffico vero; la disuguaglianza di Cauchy-Schwarz con tre dimostrazioni, la normalizzazione di r e la generalizzazione di Hölder; poi i minimi quadrati con una parabola, R², quando coincide con r², il test F e come calcolare tutto senza perdere cifre. In parte ripete di proposito la pagina dell'homework.`,
    `La sezione 1 è la teoria, la 2 una scaletta per presentare l'homework in circa cinque minuti, la 3 le domande probabili, con risposte brevi che restano chiuse: provate prima a rispondere, poi apritele. Anche le sezioni partono chiuse sotto il riepilogo qui sotto; un clic su un titolo, o l'indice, ne apre una. I numeri sono quelli della pagina dell'homework con i valori iniziali: λ = 2, T = 100 s, R = 2.000, seme 2026, e i byte in logaritmo di NSL-KDD.`,
  ],
  summary: [
    'Processo di Poisson di intensità λ: incrementi indipendenti e stazionari con N(t) ~ Poisson(λt); equivalentemente arrivi rari e singoli con probabilità λh in un intervallo breve; equivalentemente interarrivi Exp(λ) indipendenti.',
    'Interarrivi: P(X > t) = P(N(t) = 0) = e^(-λt), e l\'indipendenza degli incrementi li rende indipendenti: media 1/λ, coefficiente di variazione 1, nessuna memoria. Nella pagina: 189 arrivi in 100 s, interarrivo medio 0,526, p del KS = 0,745.',
    'Tempi di arrivo: {T_k ≤ t} = {N(t) ≥ k} dà T_k ~ Gamma(k, λ), media k/λ, varianza k/λ²; anche per convoluzione e con le funzioni generatrici. Dato N(T) = n, gli arrivi sono n tempi uniformi ordinati.',
    'Test: Kolmogorov-Smirnov esatto, Ljung-Box, χ² e indice di dispersione, Lilliefors quando l\'intensità è stimata. Un rifiuto falso su 7 test non sorprende (T_5, p = 0,026; Bonferroni 0,182).',
    'La sovrapposizione di flussi di Poisson indipendenti è di Poisson con la somma delle intensità; il diradamento casuale lascia due flussi di Poisson indipendenti; un pacchetto ogni n no (cv 1/√n). Molti flussi indipendenti e radi uniti tendono a Poisson (Palm-Khintchine).',
    'Gli arrivi veri del laboratorio non sono di Poisson: host benigni cv 2,29-2,80 (pause e timeout), uniti 1,09 finché sono tutti attivi ma 2,48 in tutto (l\'intensità cala quando gli host finiscono), nmap -T4 a raffiche (6,59), nmap -T1 su un orologio di 15 secondi (0,71).',
    'Cauchy-Schwarz: |x·y| ≤ ‖x‖ ‖y‖, uguale se e solo se x e y sono proporzionali (con il discriminante, con la proiezione, con l\'identità di Lagrange). Sui vettori centrati dà |r| ≤ 1, e 1 - r² è l\'area al quadrato dei triangoli dei punti, normalizzata. Hölder, |x·y| ≤ ‖x‖_p ‖y‖_q, segue dalla disuguaglianza di Young; il suo caso di uguaglianza, il vettore duale, è la mossa peggiore contro un rivelatore lineare, che abbassa il punteggio di ε ‖w‖_q.',
    'Parabola: minimizzare Σ (y - a - bx - cx²)², unica quando x ha tre valori distinti. R² = corr(y, ŷ)² ≥ r², non simmetrico in X e Y; R² = r² + (1 - r²)ρ² con ρ la correlazione parziale di y e x² dato x, quindi R² = r² esattamente quando ĉ = 0. NSL-KDD: r² = 0,299, R² = 0,531.',
  ],
  sections: [
    { id: 'th-theory', level: 0, title: '1. Teoria' },
    {
      id: 'th-definitions',
      level: 1,
      title: '1.1 Il processo di Poisson e le sue tre definizioni',
      blocks: [
        'Un processo di conteggio N(t) conta gli eventi in (0, t]: N(0) = 0, valori interi, mai decrescente. I tempi di arrivo T_1 < T_2 < ... sono i suoi salti e i tempi di interarrivo, gli interarrivi, sono X_1 = T_1 e X_i = T_i - T_(i-1). Il processo di Poisson di intensità λ ha tre definizioni classiche:',
        { formula: 'A. incrementi indipendenti e stazionari e N(t) ~ Poisson(λt)\nB. incrementi indipendenti e stazionari, P(N(h) = 1) = λh + o(h), P(N(h) ≥ 2) = o(h)\nC. X_1, X_2, ... indipendenti, ciascuno Exp(λ);  T_n = X_1 + ... + X_n,  N(t) = max { n : T_n ≤ t }' },
        `A dà B sviluppando e^(-λh). B dà A con le equazioni in avanti: condizionando all'ultimo istante, P_n(t + h) = P_n(t)(1 - λh) + P_(n-1)(t) λh + o(h), quindi P_n' = -λ P_n + λ P_(n-1) con P_0(0) = 1, risolta per induzione: P_n(t) = e^(-λt)(λt)^n/n!. A dà C con il teorema sugli interarrivi (1.3), C dà A con la dualità con i tempi di arrivo (1.4).`,
      ],
    },
    {
      id: 'th-simulation',
      level: 1,
      title: '1.2 Simularlo',
      blocks: [
        `Inversione: se U è uniforme su (0, 1) e F è una funzione di ripartizione continua, F^(-1)(U) ha legge F. Per l'esponenziale F^(-1)(u) = -ln(1 - u)/λ, e anche 1 - U è uniforme, quindi X = -ln(U)/λ. Gli arrivi sono le somme progressive degli interarrivi finché non superano T.`,
        `Dal conteggio: si estrae N(T) ~ Poisson(λT) (per inversione, cercando dalla moda), poi si collocano N(T) tempi uniformi in (0, T] e si ordinano. È esatto grazie all'uniformità condizionata della 1.5.`,
        `Con una griglia: passi dt = p/λ, in ciascuno un arrivo con probabilità p; il conteggio è Bin(λT/p, p), l'interarrivo dt per un numero geometrico di passi, G = ceil(ln U/ln(1 - p)). Per p → 0 la griglia diventa il processo.`,
        'Nella pagina i tre modi danno conteggi con varianza/media 1,002, 1,000 e 1,006 su 2.000 ripetizioni, e il test χ² non li distingue da Poisson(200) (p = 0,784, 0,194, 0,545).',
      ],
    },
    {
      id: 'th-gaps',
      level: 1,
      title: `1.3 Gli interarrivi: Exp(λ) e l'assenza di memoria`,
      blocks: [
        `Teorema: gli interarrivi sono indipendenti ed Exp(λ). Dimostrazione: P(X_1 > t) = P(N(t) = 0) = e^(-λt). Dato X_1 = s, X_2 > t vuol dire nessun arrivo in (s, s + t], un incremento indipendente dal passato e distribuito come N(t): P(X_2 > t | X_1 = s) = e^(-λt) qualunque sia s. Così per ogni X_n (in modo rigoroso, con la proprietà di Markov forte in T_n).`,
        { formula: 'P(X > t) = e^(-λt),  f(x) = λ e^(-λx),  E[X] = 1/λ,  Var[X] = 1/λ²,  cv = 1,  mediana = ln 2/λ\nP(X > s + t | X > s) = P(X > t)   (assenza di memoria)' },
        `L'esponenziale è l'unica legge continua senza memoria: g(t) = P(X > t) deve soddisfare g(s + t) = g(s) g(t), e le sole soluzioni monotone sono e^(-λt) (Cauchy). L'assenza di memoria degli interarrivi e l'indipendenza degli incrementi sono la stessa proprietà.`,
        `Nella pagina: 189 interarrivi con media 0,526 (1/λ = 0,5) e cv 0,985; distanza KS 0,0486, p esatto = 0,745; Ljung-Box su 10 ritardi p = 0,755. Le curve dell'assenza di memoria per s = 0, 1/(2λ), 1/λ e 2/λ stanno sulla stessa esponenziale, più rumorose man mano che restano meno interarrivi.`,
      ],
    },
    {
      id: 'th-arrivals',
      level: 1,
      title: '1.4 I tempi di arrivo: Gamma(k, λ)',
      blocks: [
        'Teorema: T_k ~ Gamma(k, λ), densità λ^k t^(k-1) e^(-λt)/(k - 1)!, media k/λ, varianza k/λ² (la legge di Erlang). Tre dimostrazioni:',
        { list: [
          'Dualità: {T_k ≤ t} = {N(t) ≥ k}, quindi P(T_k ≤ t) = 1 - Σ_(j<k) e^(-λt)(λt)^j/j!; la derivata è telescopica e dà λ e^(-λt)(λt)^(k-1)/(k-1)!.',
          'Convoluzione e induzione: la densità di T_k + X_(k+1) è ∫_0^t λ^k s^(k-1) e^(-λs)/(k-1)! · λ e^(-λ(t-s)) ds = λ^(k+1) t^k e^(-λt)/k!.',
          'Funzioni generatrici: E[e^(uX)] = λ/(λ - u), quindi E[e^(uT_k)] = (λ/(λ - u))^k, la generatrice di Gamma(k, λ). Per k grande il teorema del limite centrale rende T_k quasi normale.',
        ] },
        `La densità congiunta dei primi n arrivi è λ^n e^(-λ t_n) su 0 < t_1 < ... < t_n (il cambio di variabili dagli interarrivi ha jacobiano 1): dipende solo dall'ultimo tempo.`,
        'Nella pagina T_5 ha media 2,488 (2,5) e varianza 1,266 (1,25). Il KS rifiuta per k = 5 (p = 0,026) benché la legge sia vera: con 7 test al 5% almeno un rifiuto falso ha una probabilità di circa il 30%, e Bonferroni (0,026 × 7 = 0,182) non rifiuta la famiglia.',
      ],
    },
    {
      id: 'th-counts',
      level: 1,
      title: `1.5 I conteggi, l'uniformità condizionata e i test`,
      blocks: [
        `Da C ad A: P(N(t) = n) = P(T_n ≤ t) - P(T_(n+1) ≤ t) = e^(-λt)(λt)^n/n!. Media e varianza valgono entrambe λt, quindi l'indice di dispersione varianza/media vale 1: conteggi più regolari di Poisson (sottodispersi) sono sospetti quanto conteggi a raffiche (sovradispersi).`,
        'Uniformità condizionata: dato N(T) = n, la densità congiunta degli arrivi è λ^n e^(-λT)/P(N(T) = n) = n!/T^n su 0 < t_1 < ... < t_n < T, la densità di n uniformi ordinate. Un processo di Poisson non mette arrivi in posti privilegiati.',
        { formula: 'Kolmogorov-Smirnov: D = sup |F_n(x) - F(x)|, legge esatta per ogni n (matrice di Durbin), limite P(√n D > x) → 2 Σ (-1)^(k-1) e^(-2k²x²)\nχ² di Pearson: Σ (O - E)²/E su classi con E ≥ 5, gradi di libertà = classi - 1\ndispersione (Fisher): Σ (N_j - N̄)²/N̄ ~ χ²_(R-1) sotto Poisson, a due code\nLjung-Box: Q = n(n + 2) Σ_(h≤H) r_h²/(n - h) ~ χ²_H con l\'indipendenza' },
        `Quando l'intensità è stimata dagli stessi dati, D viene più piccola e la legge di Kolmogorov è troppo indulgente: Lilliefors (1969) ha tabulato la legge di D con il parametro stimato, che per l'esponenziale non dipende da λ; la pagina la simula con 999 campioni, quindi il suo p-value più piccolo è 0,001.`,
        'Nella pagina: indice di dispersione 1,022 (p = 0,485), χ² = 60,8 con 69 gradi di libertà (p = 0,749); gli arrivi divisi per T contro la legge uniforme: D = 0,069, p = 0,307.',
      ],
    },
    {
      id: 'th-superposition',
      level: 1,
      title: '1.6 Sovrapposizione, diradamento e la legge degli eventi rari',
      blocks: [
        `Sovrapposizione: due processi di Poisson indipendenti di intensità λ_1 e λ_2 si sommano in uno di intensità λ_1 + λ_2, e ogni arrivo viene dal secondo con probabilità λ_2/(λ_1 + λ_2) (il minimo di due esponenziali indipendenti). Diradamento: tenere ogni arrivo con probabilità p, indipendentemente, dà due processi di Poisson indipendenti di intensità pλ e (1 - p)λ; la dimostrazione è la fattorizzazione della legge congiunta dei due conteggi.`,
        `L'indipendenza è tutto il teorema: tenere un arrivo ogni n dà interarrivi Gamma(n, λ) con cv 1/√n, e conteggi tenuti e scartati che si muovono insieme. Nella pagina, con p = 1/4: diradamento casuale cv 0,954, correlazione dei conteggi 0,005; uno ogni 4 cv 0,510 (1/√4 = 0,5), correlazione 0,994.`,
        'La legge degli eventi rari (Poisson, 1837): Bin(n, p) → Poisson(np) per p → 0, con d_TV ≤ p (1 - e^(-np)) (Barbour e Hall, 1984). Palm (1943) e Khintchine (1955): la sovrapposizione di molti flussi indipendenti e radi, con qualunque legge dei loro interarrivi, tende a un processo di Poisson. Per questo il traffico aggregato è spesso vicino a Poisson mentre ogni sorgente non lo è.',
      ],
    },
    {
      id: 'th-lab',
      level: 1,
      title: '1.7 Arrivi veri: il laboratorio della tesina',
      blocks: [
        'La tesina ha catturato con Zeek venti host benigni che contattano server web (una pausa di 10-50 ms fra i contatti, timeout di 1 s, una destinazione su cinque inesistente) e nmap con i modelli -T4 e -T1. Nessuno è di Poisson, e i test dicono perché:',
        { list: [
          'Host benigni: cv da 2,29 a 2,80; nessun interarrivo sotto i 10 ms, da 10 a 20 per host di circa un secondo (i timeout): troppo pochi interarrivi brevi, troppi lunghi.',
          'I venti uniti: cv 1,089 finché sono tutti attivi (Palm-Khintchine), 2,48 in tutto perché gli host finiscono uno dopo l\'altro e l\'intensità cala.',
          'nmap -T4: raffiche, il 93,2% degli interarrivi sotto un decimo della media, cv 6,59. nmap -T1: un orologio di 15 secondi (47 interarrivi su 80 sono di 15 s, 13 di 30 s), cv 0,71.',
        ] },
        `Lilliefors rifiuta ogni flusso (p = 0,001, il più piccolo che la simulazione consente). Uno scanner lento nasconde la sua intensità ma non il suo orologio: un test degli interarrivi vede la regolarità dove una soglia sull'intensità non vede nulla. Paxson e Floyd (1995): sessioni degli utenti vicine a Poisson, i pacchetti al loro interno a raffiche.`,
      ],
    },
    {
      id: 'th-cauchy',
      level: 1,
      title: '1.8 La disuguaglianza di Cauchy-Schwarz: tre dimostrazioni',
      blocks: [
        'Per x e y in R^n, |x·y| ≤ ‖x‖ ‖y‖, con l\'uguaglianza esattamente quando x e y sono proporzionali (uno è un multiplo dell\'altro). Lo stesso vale in ogni spazio con un prodotto scalare: per le variabili aleatorie, con E[XY] come prodotto, si legge Cov(X, Y)² ≤ Var(X) Var(Y).',
        { formula: '1. discriminante:  q(t) = ‖x - t y‖² = ‖y‖² t² - 2 (x·y) t + ‖x‖² ≥ 0 per ogni t\n   quindi Δ/4 = (x·y)² - ‖x‖² ‖y‖² ≤ 0\n2. proiezione:  t* = x·y/‖y‖²,  z = x - t* y ⊥ y,  ‖x‖² = (x·y)²/‖y‖² + ‖z‖²\n3. Lagrange:  ‖x‖² ‖y‖² - (x·y)² = Σ_(i<j) (x_i y_j - x_j y_i)²' },
        'Il discriminante è l\'idea di Schwarz (1888): una parabola che non scende mai sotto lo zero ha al più una radice, e tocca lo zero esattamente quando x = t* y. La proiezione sono i minimi quadrati per l\'origine: t* è la pendenza di x su y e ‖z‖² = q(t*) la somma dei quadrati dei residui. L\'identità di Lagrange (1773) misura quanto la disuguaglianza è lontana dall\'uguaglianza: una somma di quadrati di minori 2 × 2, per n = 2 l\'area al quadrato del parallelogramma di x e y.',
        'Nella pagina, i byte inviati e ricevuti di NSL-KDD in logaritmo come due vettori di 22.544 coordinate: x·y = 81.217,9 ≤ ‖x‖ ‖y‖ = 102.213, un rapporto cos θ = 0,7946 (θ = 37,4°).',
      ],
    },
    {
      id: 'th-normalization',
      level: 1,
      title: '1.9 La normalizzazione di r',
      blocks: [
        'Centrare fa di r un coseno: con u = x - x̄ e v = y - ȳ, r = u·v/(‖u‖ ‖v‖), quindi |r| ≤ 1 per Cauchy-Schwarz, e |r| = 1 esattamente quando v = t u con t ≠ 0, cioè quando i punti stanno su una retta. Senza centrare il rapporto è il coseno dei vettori grezzi: 0,7946 sui byte di NSL-KDD, dove r = 0,5464, perché la media positiva comune fa sembrare allineati i vettori grezzi.',
        { formula: 'r = u·v/(‖u‖ ‖v‖) = cos θ\nSSE della retta = S_yy (1 - r²) = ‖z‖²   (dimostrazione 2)\n1 - r² = Σ_(i<j<k) (2 A_ijk)²/(n S_xx S_yy)\n   (Cauchy-Binet; A_ijk: il triangolo dei punti i, j, k)\nn coppie normali indipendenti:  (1 + r)/2 ~ Beta(n/2 - 1, n/2 - 1)\n   E[r] = 0,  Var(r) = 1/(n - 1)' },
        'I triangoli: Lagrange sui vettori centrati scrive S_xx S_yy - S_xy² come una somma sulle coppie di punti con il baricentro, Cauchy-Binet sulla matrice [1, x, y] come una somma sulle terne. Quindi 1 - r² è l\'area al quadrato totale dei triangoli, normalizzata, e r = ±1 esattamente quando ogni triangolo è piatto. Il quartetto di Anscombe ha 165 triangoli per insieme: 1 - r² = 0,333458 per l\'insieme I, ed entrambe le identità valgono in aritmetica esatta sui quattro insiemi, le cui nuvole non si somigliano affatto.',
        'Il limite non dice quanto r diventa grande per caso. Per n coppie normali indipendenti (Fisher, 1915) la densità di r è proporzionale a (1 - r²)^((n - 4)/2): uniforme su (-1, 1) per n = 4, dove P(|r| ≥ 0,5) = 0,5, concentrata vicino a 0 per n = 30, dove P(|r| ≥ 0,5) = 0,0049. La pagina simula 2.000 campioni di ogni dimensione, e il KS non rifiuta la legge esatta (n = 4: D = 0,019, p = 0,457).',
      ],
    },
    {
      id: 'th-holder',
      level: 1,
      title: '1.10 La disuguaglianza di Hölder e l\'attacco peggiore',
      blocks: [
        'Per 1 ≤ p ≤ ∞ e il coniugato q, 1/p + 1/q = 1: |x·y| ≤ Σ |x_i y_i| ≤ ‖x‖_p ‖y‖_q (Rogers, 1888; Hölder, 1889), e p = q = 2 è Cauchy-Schwarz. La dimostrazione passa per la disuguaglianza di Young fra due numeri, a b ≤ a^p/p + b^q/q, uguale se e solo se a^p = b^q: per la concavità del logaritmo (Jensen con i pesi 1/p e 1/q), oppure con le aree, perché la regione sotto s = t^(p-1) fino ad a e la regione alla sua sinistra fino a b coprono il rettangolo [0, a] × [0, b]. Applicata ad a = |x_i|/‖x‖_p e b = |y_i|/‖y‖_q e sommata, il lato destro vale 1/p + 1/q = 1.',
        { formula: 'a b ≤ a^p/p + b^q/q   (Young; uguale se e solo se b = a^(p-1))\n|x·y| ≤ ‖x‖_p ‖y‖_q,   uguale per y*_i = sign(x_i) |x_i|^(p-1)/‖x‖_p^(p-1)\n‖x‖_p = max { x·y : ‖y‖_q ≤ 1 }   (la norma duale)\n‖x + y‖_p ≤ ‖x‖_p + ‖y‖_p   (Minkowski, 1896)\nM_p = (Σ |x_i|^p/n)^(1/p) non decresce mai in p   (Lyapunov, 1901)' },
        'Le conseguenze: Minkowski segue dalla dualità, perché il massimo di una somma non supera la somma dei massimi; Lyapunov confronta i momenti, (E|X|^p)^(1/p) ≤ (E|X|^r)^(1/r) per p < r, che è Hölder per |X|^p e 1; e log ‖x‖_(1/θ) è convessa in θ, quindi il rapporto |x·y|/(‖x‖_p ‖y‖_q) ha un solo picco come funzione di θ = 1/p. Sui byte di NSL-KDD vale 0,3703 per p = 1, 0,7946 per p = 2 (il picco è lì vicino) e 0,2949 per p = ∞; per il compagno y = x^(p0 - 1) tocca 1 in p = p0.',
        'La sicurezza: un rivelatore lineare dà l\'allarme quando s(z) = b + w·z > 0. Un attaccante che può cambiare le caratteristiche di δ con ‖δ‖_p ≤ ε abbassa s al più di ε ‖w‖_q, per Hölder, e il vettore duale raggiunge quel limite; per p = ∞ sposta ogni caratteristica di ε contro il segno del suo peso, il fast gradient sign method (Goodfellow, Shlens e Szegedy, 2015). ‖w‖_1 cresce con il numero delle caratteristiche: su NSL-KDD il rivelatore su 2 colonne riconosce 10.669 attacchi su 12.833 con 1.127 falsi allarmi, quello su 14 colonne 10.929 con 955, ma con ε = 0,5 deviazioni standard per colonna la mossa peggiore in ℓ^∞ annulla il 90,6% dei riconoscimenti del secondo (‖w‖_1 = 1,151) e il 14,2% del primo. In ℓ^2 le quattordici colonne perdono il 14,8%.',
      ],
    },
    {
      id: 'th-parabola',
      level: 1,
      title: '1.11 I minimi quadrati con una parabola',
      blocks: [
        `Si minimizza F(a, b, c) = Σ (y_i - a - b x_i - c x_i²)². Annullando il gradiente si hanno le equazioni normali X'X β = X'y con X = [1, x, x²]. L'hessiana 2 X'X è definita positiva se e solo se x ha almeno tre valori distinti: v'X'Xv = Σ (v_0 + v_1 x_i + v_2 x_i²)² si annulla solo se un polinomio di grado ≤ 2 ha tutti gli x_i come radici. Con due valori distinti (Anscombe IV) infinite parabole si adattano altrettanto bene.`,
        { formula: "X'X β = X'y:   [n Σx Σx²; Σx Σx² Σx³; Σx² Σx³ Σx⁴] (a, b, c)' = (Σy, Σxy, Σx²y)'\nF(β) = F(β*) + (β - β*)' X'X (β - β*)      (completando il quadrato: β* è l'unico minimo)\npolinomi ortogonali p_0 = 1, p_1 = x - x̄, p_2 = x² meno la sua proiezione:  F = SSE + Σ_k |p_k|² (γ_k - α_k)²" },
        'Nella base ortogonale ogni coefficiente si minimizza per conto suo: α_1 è la pendenza della retta e α_2 ciò che la parabola aggiunge. Su NSL-KDD in logaritmo la parabola è y = 0,162 + 1,742 x - 0,309 x², rivolta verso il basso con il vertice in x = 2,82; c = -0,309 ± 0,003, t = -105,7.',
        'Le due parabole, y su x e x su y, non condividono il loro R² come le due rette condividono r²: su NSL-KDD 0,531 e 0,299.',
      ],
    },
    {
      id: 'th-determination',
      level: 1,
      title: '1.12 R² per la parabola: che cosa cambia',
      blocks: [
        `Con l'intercetta SST = SSR + SSE, perché i residui sono ortogonali a ogni colonna di X: R² = SSR/SST = 1 - SSE/SST. La stessa ortogonalità dà Σ (y - ȳ)(ŷ - ȳ) = SSR, quindi R² = corr(y, ŷ)²: il quadrato di una correlazione, ma fra y e i valori adattati, la correlazione multipla di y con (x, x²).`,
        { list: [
          'Non è corr(X, Y)²: solo per la retta ŷ è una funzione lineare di x.',
          'Non è mai più piccolo di r²: la retta è la parabola con c = 0. Più coefficienti non spiegano mai meno, anche se sono rumore: da qui il test F e R² corretto.',
          'Non è simmetrico in X e Y (1.11).',
          'Non cambia con i cambi di unità di x e y: lo spazio generato da 1, x, x² non cambia.',
          'Misura una famiglia di curve, non la forza di una relazione: Y = X² su -3, ..., 3 ha r = 0 e R² = 1.',
          'Senza intercetta la scomposizione non vale, e l\'"R²" non centrato è un altro numero.',
        ] },
      ],
    },
    {
      id: 'th-equality',
      level: 1,
      title: '1.13 Quando R² è uguale a r²',
      blocks: [
        'Siano e i residui di y su (1, x) e w quelli di x² su (1, x). La parabola proietta y su span(1, x, w) = span(1, x) ⊕ span(w), quindi SSE_parabola = SSE_retta - (e·w)²/|w|² e',
        { formula: 'R² - r² = (e·w)²/(|w|² SST) = (1 - r²) ρ²,   ρ = corr(e, w) = correlazione parziale di y e x² dato x\nĉ = (e·w)/|w|²,   e·w = Σ e_i x_i²\nR² = r²  <=>  ρ = 0  <=>  ĉ = 0  <=>  i residui della retta sono incorrelati con x²' },
        `Quando succede: punti su una retta (e = 0); x con due valori distinti (w = 0); residui ortogonali a x² per coincidenza o per costruzione. Mai per caso con dati veri: sotto H0 l'eccesso ha media circa (1 - r²)/(n - 2). Con x simmetrica, una U simmetrica non aggiunge nulla alla pendenza: lì la retta è più cieca.`,
        `Nella pagina l'identità vale in aritmetica esatta su ogni dataset (9 su 10; Anscombe IV è singolare). Anscombe II: r² = 0,666, R² = 0,9999995. Galton: r² = 0,2105, R² = 0,2144, ρ = 0,071. Simulato con c = 0: R² - r² = 0,0003.`,
      ],
    },
    {
      id: 'th-inference',
      level: 1,
      title: '1.14 Il test F, R² corretto e i gradi più alti',
      blocks: [
        'La parabola è migliore, o R² cresce solo per un coefficiente in più? Sotto H0: c = 0 con errori normali,',
        { formula: 'F = (SSE_retta - SSE_parabola) / (SSE_parabola/(n - 3)) ~ F(1, n - 3),   F = t² di ĉ\nR² corretto = 1 - (1 - R²)(n - 1)/(n - p - 1)      (Ezekiel, 1930)\nAIC = n ln(SSE/n) + 2(p + 1),   BIC = n ln(SSE/n) + (p + 1) ln n' },
        'NSL-KDD: F = 11.182, p = 1,4 × 10^-1974 (calcolato in logaritmo, il numero stesso va sotto il minimo dei double). Galton: F = 4,64, p = 0,031, significativo al 5% per 0,004 di varianza spiegata: significatività statistica, non pratica. Anscombe II: p = 1,9 × 10^-24 con 11 punti.',
        'Gradi più alti: R² non diminuisce mai, e il grado n - 1 interpola n punti distinti. Su NSL-KDD R² va da 0,299 a 0,646 al grado 10 e BIC preferisce ancora il più alto: con 22.544 punti ogni curvatura è significativa, e il polinomio che oscilla mostra che la significatività non è un modello.',
      ],
    },
    {
      id: 'th-numerics',
      level: 1,
      title: `1.15 Calcolarlo: condizionamento e aritmetica esatta`,
      blocks: [
        `κ(X'X) = κ(X)², e l'errore relativo di una soluzione calcolata può arrivare a κ per l'unità di arrotondamento 1,1 × 10^-16. Quando x è lontana da 0 le colonne 1, x, x² sono quasi parallele. Rimedi: centrare e scalare x; risolvere con la QR di Householder, il cui errore dipende da κ(X), non dal suo quadrato (Golub, 1965); oppure usare i polinomi ortogonali (Forsythe, 1957).`,
        `Anscombe II con uno spostamento sommato a x: κ(X'X) passa da 9,1 × 10^5 a 1,4 × 10^30 con 10^4, dove le equazioni normali tengono 4 cifre di R²; con 10^6 restituiscono 0,666, l'r² della retta. La QR su x grezza fallisce con 10^8; la QR su x centrata e scalata (κ = 7,34) dà il double più vicino per ogni spostamento.`,
        `Verifica esatta: i dati sono frazioni m/10^k; con BigInt le equazioni normali si risolvono con la regola di Cramer sugli interi, ed entrambe le identità, corr(y, ŷ)² = R² e R² = r² + (1 - r²)ρ², valgono esattamente; l'R² della pagina è il double più vicino a quello esatto.`,
      ],
    },
    {
      id: 'th-outline',
      level: 0,
      title: '2. Scaletta della presentazione (circa 5 minuti)',
      blocks: [
        {
          outline: [
            { time: '0:00', title: 'La consegna', text: 'Simulare un processo di Poisson, confrontare le leggi empiriche dei tempi di arrivo e di interarrivo con quelle teoriche e dimostrarle; dimostrare Cauchy-Schwarz e Hölder; rifare la regressione con una parabola e discutere quando R² coincide con r².' },
            { time: '0:30', title: 'Definizioni e simulazione', text: 'Tre definizioni equivalenti e tre simulazioni che le seguono: interarrivi per inversione, conteggio più tempi uniformi, una griglia di Bernoulli. Stessi conteggi, varianza/media 1,00.' },
            { time: '1:00', title: 'Interarrivi e tempi di arrivo', text: 'P(X > t) = P(N(t) = 0) = e^(-λt), assenza di memoria; {T_k ≤ t} = {N(t) ≥ k} dà Gamma(k, λ). p del KS = 0,745; T_5 rifiutato a 0,026, Bonferroni 0,182.' },
            { time: '1:40', title: 'Conteggi, sovrapposizione, diradamento', text: 'Conteggi di Poisson (dispersione 1,02), uniformità condizionata; sovrapposizione e diradamento casuale mantengono Poisson, uno ogni n no (cv 0,51, correlazione 0,994).' },
            { time: '2:10', title: 'Traffico vero', text: 'Host benigni cv 2,5, uniti 1,09 finché sono tutti attivi ma 2,48 in tutto; nmap -T4 a raffiche, -T1 un orologio di 15 s. Un test degli interarrivi scopre uno scanner lento.' },
            { time: '2:40', title: 'Cauchy-Schwarz e Hölder', text: 'Tre dimostrazioni; |r| ≤ 1, con 1 - r² come aree al quadrato dei triangoli (esatto su Anscombe); r per caso, uniforme per n = 4. Hölder con Young e il suo vettore duale: l\'attacco peggiore abbassa il punteggio di ε ‖w‖_q, e annulla il 90,6% dei riconoscimenti su 14 colonne con ε = 0,5.' },
            { time: '3:30', title: 'La parabola e R²', text: 'Equazioni normali, completamento del quadrato, polinomi ortogonali; R² = corr(y, ŷ)² ≥ r², non simmetrico. NSL-KDD: 0,299 contro 0,531.' },
            { time: '4:10', title: 'Quando R² = r², e conclusione', text: 'R² = r² + (1 - r²)ρ²: uguali se e solo se ĉ = 0; dimostrazione con le proiezioni, verifica esatta su ogni dataset. Test F, gradi più alti, condizionamento. 84 verifiche su 84.' },
          ],
        },
        { note: 'Numeri da ricordare: 189 arrivi, interarrivo medio 0,526, p del KS 0,745; T_5 p 0,026, Bonferroni 0,182; dispersione 1,022; uno ogni 4: cv 0,510, correlazione 0,994; laboratorio cv 2,29-2,80, uniti 1,089 e 2,48, -T4 6,59, -T1 0,71; coseno 0,795 contro r 0,546; P(|r| ≥ 0,5) 0,5 per n = 4, 0,0049 per n = 30; rapporto di Hölder 0,370, 0,795, 0,295 per p = 1, 2, ∞; con ε = 0,5, 90,6% (ℓ^∞, 14 colonne) contro 14,2% (2 colonne); NSL-KDD r² 0,299, R² 0,531, ρ -0,576; Galton p del test F 0,031.' },
      ],
    },
    {
      id: 'th-questions',
      level: 0,
      title: '3. Domande probabili',
      blocks: [
        {
          qa: [
            { q: 'Dimostri che i tempi di interarrivo sono esponenziali.', a: 'P(X_1 > t) = P(N(t) = 0) = e^(-λt). Dato X_1 = s, X_2 > t vuol dire nessun arrivo in (s, s + t], un incremento indipendente dal passato con la legge di N(t): la probabilità è e^(-λt) qualunque sia s, quindi X_2 è indipendente da X_1 ed Exp(λ); lo stesso per ogni interarrivo.' },
            { q: 'Qual è la legge del k-esimo tempo di arrivo, e perché?', a: 'Gamma(k, λ), la legge di Erlang: T_k ≤ t esattamente quando N(t) ≥ k, quindi P(T_k ≤ t) = 1 - Σ_(j<k) e^(-λt)(λt)^j/j!, la cui derivata è λ^k t^(k-1) e^(-λt)/(k - 1)!. Equivalentemente T_k è una somma di k Exp(λ) indipendenti, per convoluzione o con le generatrici. Media k/λ, varianza k/λ².' },
            { q: 'Come ha simulato il processo?', a: 'In tre modi: interarrivi -ln(U)/λ per inversione; un conteggio di Poisson per inversione e poi tempi uniformi ordinati (esatto per l\'uniformità condizionata); una griglia di Bernoulli con passi p/λ, saltando i passi vuoti con un numero geometrico. I conteggi concordano: varianza/media 1,002, 1,000, 1,006.' },
            { q: 'Come confronta le distribuzioni empiriche con quelle teoriche?', a: 'Con la distanza di Kolmogorov-Smirnov D fra la funzione di ripartizione empirica e quella teorica, la cui legge è nota esattamente per ogni n (matrice di Durbin): nella pagina D = 0,049 con 189 interarrivi, p = 0,745. Graficamente con istogrammi, funzioni di ripartizione e grafici quantile-quantile; per i conteggi il test χ² e l\'indice di dispersione.' },
            { q: 'Uno dei suoi test ha rifiutato un\'ipotesi vera. È un problema?', a: 'No: al 5% un\'ipotesi vera si rifiuta una volta su venti. T_5 ha dato p = 0,026 fra 7 test; la probabilità di almeno un rifiuto è circa il 30%. Bonferroni corregge la famiglia, 0,026 × 7 = 0,182. Allo stesso modo 58 test KS su 1.000 sui flussi uniti hanno rifiutato, il 5,8%.' },
            { q: 'Perché Lilliefors e non il KS sui dati veri?', a: 'Perché l\'intensità è stimata dagli stessi dati: l\'esponenziale stimata è più vicina ai dati, D è più piccola, e la legge di Kolmogorov dà p-value troppo grandi. La legge di Lilliefors tiene conto della stima; per l\'esponenziale non dipende da λ, e la pagina la simula.' },
            { q: 'Il traffico di rete è di Poisson?', a: 'Non al livello delle connessioni di un host: nel laboratorio il cv è da 2,3 a 2,8 per gli host benigni e lo scanner è a raffiche (-T4, 6,59) o periodico (-T1, 0,71). Molte sorgenti indipendenti unite si avvicinano (1,09 finché i venti sono attivi), ma un\'intensità che cambia lo rompe di nuovo. Paxson e Floyd: sessioni vicine a Poisson, pacchetti a raffiche.' },
            { q: 'Che cosa sono sovrapposizione e diradamento, e perché contano in sicurezza?', a: 'Flussi di Poisson indipendenti si sommano in un flusso di Poisson con la somma delle intensità, quindi un attacco si vede come un\'intensità più alta; il campionamento casuale e indipendente mantiene flussi di Poisson, quello deterministico uno ogni n no (interarrivi Gamma(n, λ)).' },
            { q: 'Dimostri la disuguaglianza di Cauchy-Schwarz.', a: 'Per y ≠ 0, q(t) = ‖x - t y‖² = ‖y‖² t² - 2 (x·y) t + ‖x‖² non è mai negativa, quindi il suo discriminante non è positivo: (x·y)² ≤ ‖x‖² ‖y‖². Uguaglianza se e solo se q ha una radice, cioè x = t y. In alternativa si proietta x sulla retta di y e si usa Pitagora, oppure l\'identità di Lagrange ‖x‖² ‖y‖² - (x·y)² = Σ_(i<j) (x_i y_j - x_j y_i)².' },
            { q: 'Perché |r| ≤ 1, e quando vale 1?', a: 'r è il coseno dell\'angolo fra i vettori centrati x - x̄ e y - ȳ, quindi Cauchy-Schwarz lo limita a 1, e |r| = 1 se e solo se sono proporzionali, cioè i punti stanno su una retta non orizzontale. 1 - r² = SSE/S_yy, e per Cauchy-Binet è la somma normalizzata delle aree al quadrato dei triangoli dei punti: zero se e solo se sono tutti piatti.' },
            { q: 'Enunci e dimostri la disuguaglianza di Hölder.', a: 'Per 1/p + 1/q = 1, Σ |x_i y_i| ≤ ‖x‖_p ‖y‖_q. La disuguaglianza di Young a b ≤ a^p/p + b^q/q, dalla concavità del logaritmo, applicata a |x_i|/‖x‖_p e |y_i|/‖y‖_q e sommata dà al più 1/p + 1/q = 1. Uguaglianza se e solo se |y_i|^q è proporzionale a |x_i|^p e i segni di x_i y_i concordano.' },
            { q: 'Che cosa c\'entra Hölder con la sicurezza?', a: 'Un rivelatore lineare dà l\'allarme quando b + w·z > 0. Una mossa δ con ‖δ‖_p ≤ ε cambia il punteggio al più di ε ‖w‖_q (Hölder), e il vettore duale ci arriva; per p = ∞ è il fast gradient sign method. ‖w‖_1 cresce con il numero delle caratteristiche: il rivelatore su 14 colonne, migliore sui dati puliti, perde il 90,6% dei riconoscimenti con ε = 0,5, quello su 2 colonne il 14,2%.' },
            { q: 'Come si definisce R² per la parabola, e che cosa cambia rispetto alla retta?', a: 'R² = 1 - SSE/SST = SSR/SST = corr(y, ŷ)². Non è più corr(X, Y)², non è mai più piccolo di r², non è simmetrico in X e Y, e misura quanto bene si adatta la famiglia delle parabole, non la forza di una relazione.' },
            { q: 'Quando R² è uguale a r²?', a: 'Quando x ha almeno tre valori distinti, esattamente quando ĉ = 0, cioè quando i residui della retta sono incorrelati con x²; in generale R² = r² + (1 - r²)ρ² con ρ la correlazione parziale di y e x² dato x. Anche, banalmente, quando x assume due valori e quando i punti stanno su una retta.' },
            { q: 'R² è salito. La parabola è davvero migliore?', a: 'Si verifica H0: c = 0 con F = (SSE_retta - SSE_parabola)/(SSE_parabola/(n - 3)) ~ F(1, n - 3), il quadrato del t di ĉ. Si confrontano anche R² corretto, AIC e BIC. Galton: F = 4,64, p = 0,031, significativo ma solo 0,004 di varianza: i campioni grandi rendono significativi effetti minimi.' },
            { q: 'Perché non risolvere semplicemente le equazioni normali?', a: 'Perché κ(X\'X) = κ(X)²: con x lontana da 0 le colonne sono quasi parallele e si perdono cifre. Anscombe II spostato di 10^4: le equazioni normali tengono 4 cifre di R², con 10^6 restituiscono l\'r² della retta. La QR su x centrata e scalata le tiene tutte.' },
            { q: 'Come ha controllato i numeri?', a: '84 verifiche contro riferimenti indipendenti: il laboratorio riletto in Python dai file conn.log, le simulazioni contro un porting in Python del generatore, le leggi contro SciPy e mpmath, le disuguaglianze contro le frazioni esatte, NumPy, la beta di SciPy e mpmath, le parabole contro NumPy e le frazioni esatte.' },
          ],
        },
      ],
    },
  ],
};

// le sezioni partono chiuse sotto un breve riepilogo, come per gli Homework #7 e #8
const THEORY = { en, it, collapsed: true };
export default THEORY;
