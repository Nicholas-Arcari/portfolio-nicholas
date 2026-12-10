// src/pages/statistics/theory/homework10.js
// La teoria dietro all'Homework #10: dalla passeggiata aleatoria al moto
// browniano, il moto browniano geometrico e il processo di
// Ornstein-Uhlenbeck (soluzioni, leggi, confronto), l'errore delle
// simulazioni a passi, il riconoscimento da una traiettoria (Dickey e
// Fuller) e due serie vere; la Poisson come limite della multinomiale, con la
// distanza fra le due leggi; le disuguaglianze di Markov e di Chebyshev nel
// discreto, nel continuo e in generale, quelle piu' strette e la soglia di un
// allarme. Poi la scaletta per presentarlo e le domande probabili, in inglese
// e in italiano. I numeri citati sono quelli della pagina dell'homework con i
// valori iniziali (seme 2026).

const en = {
  intro: [
    "This page collects the theory behind Homework #10, so that it can be studied and explained at the desk: the two processes born from changing one line of the previous simulation, geometric Brownian motion (GBM) and the Ornstein-Uhlenbeck process (OU); the Poisson law as the limit of the multinomial; Markov's and Chebyshev's inequalities, with the extension to continuous laws. Some of it repeats the homework page on purpose.",
    'Section 1 is the theory, section 2 an outline for presenting the homework in about five minutes, section 3 the likely questions, with short answers that stay closed: try first, then open them. The sections start closed under the summary below; a click on a title, or the index, opens one. The numbers are those of the homework page with its initial values: GBM with S_0 = 100, μ = 0.05, σ = 0.4; OU with x_0 = 180, m = 100, θ = 2, σ = 40; 2,000 paths up to time 4, seed 2026.',
  ],
  summary: [
    'The loop of the simulation is always x_(i+1) = x_i + Δx_i, and only the increment changes. Poisson: Δx = 1 with probability λΔt. Brownian motion: Δx = √Δt ε. GBM: Δx = μ x Δt + σ x √Δt ε. OU: Δx = θ (m - x) Δt + σ √Δt ε.',
    'Brownian motion: W_0 = 0, independent increments, W_t - W_s ~ N(0, t - s), continuous paths. It is the limit of the random walk divided by √n. The sum of the squared steps tends to t: this is the rule (dW)² = dt.',
    'GBM: S_t = S_0 exp((μ - σ²/2) t + σ W_t), lognormal and always positive. The mean is S_0 e^(μt), the median S_0 e^((μ - σ²/2) t): the typical path grows at μ - σ²/2, not at μ.',
    'OU: X_t = m + (x_0 - m) e^(-θt) + σ ∫_0^t e^(-θ(t-s)) dW_s, normal. The variance stops at σ²/(2θ), and a deviation halves every ln 2/θ.',
    'Side by side: in GBM a push stays for ever, in proportion, and the variance keeps growing; in OU the push fades like e^(-θt). At time 4 the variances are 13,374 and 400.',
    'With steps: Euler-Maruyama has strong order 1/2 on GBM and 1 on OU, Milstein has order 1. The page uses the exact steps, right for every Δt.',
    'Multinomial with rare types: P(N_1 = x_1, ..., N_r = x_r) → Π_i e^(-λ_i) λ_i^(x_i)/x_i!. The limit is a product, so the counts become independent Poisson variables. The distance falls like 1/n and is at most Λ²/n (Le Cam), with Λ the sum of the λ_i.',
    'Markov: for X ≥ 0, P(X ≥ a) ≤ E X/a. The proof for every law is one line: a 1{X ≥ a} ≤ X, then take the mean.',
    'Chebyshev: P(|X - μ| ≥ kσ) ≤ 1/k². It is Markov on (X - μ)². Some laws reach the two bounds, so they cannot be improved without knowing more about the law.',
  ],
  sections: [
    { id: 'th-theory', level: 0, title: '1. Theory' },
    {
      id: 'th-brownian',
      level: 1,
      title: '1.1 From the previous simulation to Brownian motion',
      blocks: [
        'The simulation of Homework #9 built the Poisson process on a grid: at every step Δt the count goes up by 1 with probability λΔt. The walk of Homework #3 is the same loop, with steps +1 and -1. For a new process only the increment changes.',
        { formula: 'loop:              x_(i+1) = x_i + Δx_i,   ε ~ N(0, 1) new at every step\nPoisson:           Δx = 1 with probability λΔt, otherwise 0\nrandom walk:       Δx = ±√Δt, with probability 1/2 each\nBrownian motion:   Δx = √Δt ε\nGBM:               Δx = μ x Δt + σ x √Δt ε\nOU:                Δx = θ (m - x) Δt + σ √Δt ε' },
        'Why √Δt: in a time t there are t/Δt independent steps, and their variances add up. With steps of size √Δt the total variance is t, whatever Δt is. With steps of size Δt it would be t Δt, which vanishes as the grid is refined: no chance would be left.',
        "Definition of Brownian motion W: W_0 = 0, independent increments over disjoint intervals, W_t - W_s ~ N(0, t - s) for s < t, continuous paths. The walk with n steps per unit of time, divided by √n, converges to it: at every fixed time by the central limit theorem, as a whole path by Donsker's theorem (1951). The same holds for the Poisson process of rate n without its mean, (N_t - nt)/√n.",
        'Quadratic variation: Σ (ΔW)² over the steps up to t has mean t and variance 2tΔt, so it tends to t. For a differentiable function the same sum tends to 0. This is the rule (dW)² = dt. The increments divided by Δt are of size 1/√Δt, which diverges: the paths are continuous but have no derivative.',
        'On the page, with 25 jumps per unit of time, the distance from N(0, 1) at time 1 is 0.0793 for the walk and 0.0529 for the Poisson process, and it falls like 1/√n. The sums of the squared jumps are 1, 1.160 and 1.012 (walk, Poisson, Brownian motion).',
      ],
    },
    {
      id: 'th-gbm',
      level: 1,
      title: '1.2 Geometric Brownian motion',
      blocks: [
        'Equation: dS = μ S dt + σ S dW. At every instant the change is proportional to the value: it is the model of a quantity that moves by percentages, such as a price. The solution comes from the logarithm.',
        { formula: 'ln S_(i+1) - ln S_i = ln(1 + u_i) = u_i - u_i²/2 + ...,   u_i = μ Δt + σ √Δt ε_i\nΣ u_i  →  μ t + σ W_t,      Σ u_i²  →  σ² t\nS_t = S_0 exp((μ - σ²/2) t + σ W_t)' },
        "This is Itô's formula for the logarithm: d(ln S) = dS/S - (1/2)(dS)²/S², with (dS)² = σ² S² dt. The term -σ²/2 comes from the squares of the increments. For a function with a derivative they would vanish; here they add up to σ² t.",
        'ln S_t is normal with mean ln S_0 + (μ - σ²/2) t and variance σ² t. So S_t is lognormal: always positive, with a long tail on the right.',
        { formula: 'mean       E S_t = S_0 e^(μt)\nmedian     S_0 e^((μ - σ²/2) t)\nvariance   S_0² e^(2μt) (e^(σ² t) - 1)\n           from E e^(aZ) = e^(a²/2) for Z ~ N(0, 1)' },
        'The mean and the typical path can go in opposite directions. Here μ - σ²/2 = -0.03: at time 4 the mean is 122.14, the median 88.69, and 56.0% of the paths end below the starting value. A few very high paths pull the mean up.',
        'Exact step: S(t + Δt) = S(t) exp((μ - σ²/2) Δt + σ √Δt ε), right for every Δt. On the 2,000 final values the Kolmogorov-Smirnov test against the exact lognormal gives D = 0.0250, p = 0.163.',
      ],
    },
    {
      id: 'th-ou',
      level: 1,
      title: '1.3 The Ornstein-Uhlenbeck process',
      blocks: [
        'Equation: dX = θ (m - X) dt + σ dW. The further X is from the level m, the stronger the pull θ. Uhlenbeck and Ornstein (1930) used it for the speed of a particle in a fluid. The solution comes from an integrating factor, as for an ordinary linear equation.',
        { formula: 'Y_t = e^(θt) (X_t - m)   →   dY = σ e^(θt) dW      (the two terms with θ cancel)\nX_t = m + (x_0 - m) e^(-θt) + σ ∫_0^t e^(-θ(t-s)) dW_s\nX_t ~ N( m + (x_0 - m) e^(-θt),  σ² (1 - e^(-2θt))/(2θ) )\nas t → ∞:   N(m, σ²/(2θ))\nCov(X_s, X_t) = e^(-θ(t-s)) Var X_s   for s ≤ t' },
        "There is no correction like that of GBM, because e^(θt) is not random. The integral is the limit of sums of independent normal values, so it is normal, and its variance is the sum of theirs: σ² ∫_0^t e^(-2θ(t-s)) ds.",
        'The variance stops because two forces balance: the noise adds σ² per unit of time, the pull takes away 2θ times the variance. They are equal at σ²/(2θ), here 400. A deviation halves every ln 2/θ, whatever its size: here every 0.347 units of time.',
        'Exact step, with a = e^(-θΔt): X(t + Δt) = m + a (X(t) - m) + √(σ² (1 - a²)/(2θ)) ε. On a grid OU is an autoregression of order 1.',
        'On the page the test on the 2,000 final values rejects, although the law is right: D = 0.0345, p = 0.0167. A single p-value does not decide. Over 200 repeated simulations of 500 paths the rejections are 4.5% for GBM and 6.5% for OU; with a promised 5%, anything between 2.0% and 8.0% is normal.',
      ],
    },
    {
      id: 'th-compare',
      level: 1,
      title: '1.4 The two processes side by side',
      blocks: [
        {
          table: {
            cols: ['What', 'Geometric Brownian', 'Ornstein-Uhlenbeck'],
            rows: [
              ['Noise', 'proportional to the value, σ S dW', 'constant, σ dW'],
              ['Possible values', 'only positive', 'negative too'],
              ['Law at time t', 'lognormal', 'normal'],
              ['Mean', 'S_0 e^(μt)', 'm + (x_0 - m) e^(-θt)'],
              ['Variance', 'without limit if 2μ + σ² > 0', 'stops at σ²/(2θ)'],
              ['Stationary law', 'none', 'N(m, σ²/(2θ))'],
              ['Effect of a push', 'stays for ever, in proportion', 'fades like e^(-θt)'],
              ['Correlation between s and t', '√(s/t), for the logarithms', 'about e^(-θ(t-s))'],
              ['Hard to estimate', 'the growth μ', 'the pull θ'],
            ],
          },
        },
        'On the page, at time 4 the variance is 13,374 for GBM and 400 for OU. Between time 2 and time 4 the correlation is 0.707 for GBM (on the logarithms) and 0.018 for OU.',
        'In security: for a measure that comes back to its level, such as a latency or the scans per day, an alarm with a fixed threshold makes sense. For one that wanders the level says nothing, and the thing to watch is the size of the change.',
      ],
    },
    {
      id: 'th-steps',
      level: 1,
      title: '1.5 How wrong a step-by-step simulation is',
      blocks: [
        "When the exact step is not known, the coefficients are kept fixed for the length of a step. For dx = a(x) dt + b(x) dW, Euler-Maruyama is x_(i+1) = x_i + a(x_i) Δt + b(x_i) ΔW_i. Milstein adds (1/2) b(x_i) b'(x_i) (ΔW_i² - Δt).",
        'The strong error is √(E (X_T - Y_n)²), with the same noise for the exact solution X_T and for the one with n steps, Y_n. The method has order p if the error falls like Δt^p.',
        "The main error of an Euler step is b b' (ΔW² - Δt)/2: mean 0, standard deviation proportional to Δt. The errors of the steps are uncorrelated, so their variances add up: n steps give n Δt² = T Δt, and the root is of order 1/2. Milstein adds that very term and reaches order 1. In OU the noise does not depend on x, so b' = 0: Euler already has order 1.",
        'On the page, from 512 to 1,024 steps the error is divided by 1.414 with Euler on GBM, by 2.000 with Milstein and by 2.001 with Euler on OU. For GBM the error is known exactly, because every step multiplies by an independent factor and the means become powers.',
        'If only the law of the final value matters (the weak error), Euler has order 1 on GBM too.',
        'Stability: on OU Euler multiplies the mean deviation by 1 - θΔt at every step, so it needs θΔt < 2. Even then the variance it settles at, σ²/(2θ - θ²Δt), is too large: with θ = 3, σ = 40 and Δt = 0.5 it is 1,067 instead of 267.',
      ],
    },
    {
      id: 'th-recognize',
      level: 1,
      title: '1.6 Telling them apart from one path',
      blocks: [
        'Observed every Δt, the two processes are the same model, y_(i+1) = c + b y_i + e_i: b = 1 for the logarithm of GBM, b = e^(-θΔt) < 1 for OU. Least squares estimates c and b, and from them θ = -ln(b)/Δt and m = c/(1 - b).',
        'Two things are hard. The growth of GBM has standard error σ/√T: it depends on the duration, not on how often one looks. With σ = 0.4 per year it takes 256 years for a growth of 5% to be two standard errors away from zero. And the estimate of b is too low, on average by about (1 + 3b)/n, so even a walk seems to come back.',
        "Dickey and Fuller's test (1979). Null hypothesis: b = 1, a GBM. Alternative: b < 1, an OU. The statistic is the t of the slope in the regression of y_(i+1) - y_i on y_i. If b = 1 the variable y_i is a random walk, the central limit theorem does not apply and t does not follow Student's law: the 5% threshold is -2.87, not -1.64. With the wrong threshold one would see a return that is not there in 46.4% of the cases.",
        'The power depends on how long the observation is in units of 1/θ, not on how many points it has. With a length of 8/θ the test recognizes OU about one time in four; with 32/θ almost always, 98.7% with 50 points and 99.5% with 250.',
      ],
    },
    {
      id: 'th-series',
      level: 1,
      title: '1.7 Two real series',
      blocks: [
        'Two daily series of 730 days, from 10 December 2024 to 9 December 2026, studied on the logarithms: the IP addresses that tried port 22 (SSH) of the DShield sensors, and the price of Ethereum in dollars.',
        {
          table: {
            cols: ['Quantity', 'SSH scans', 'Price of Ethereum'],
            rows: [
              ['Estimated b', '0.7026', '0.9938'],
              ["Dickey and Fuller's t (threshold -2.87)", '-11.26', '-1.38'],
              ['p-value', '1.00 × 10^-4', '0.59'],
              ['Half-life of a deviation, days', '2.0', '111.1'],
              ['Changes uncorrelated? p-value', '9.38 × 10^-17', '0.89'],
              ['Squared changes uncorrelated? p-value', '5.29 × 10^-26', '0.0027'],
              ['Kurtosis of the changes (normal: 3)', '26.5', '6.6'],
            ],
          },
        },
        'The scans come back to a level of about 13,662 addresses per day, and a deviation halves in 2.0 days. For the price GBM is not rejected, which does not prove it: a very slow return would escape the test.',
        'Both models are approximations. The daily changes of the price show no correlation, but their squares do: agitated days come in groups, while GBM has a constant volatility. And both series have more extreme days than a normal law foresees.',
      ],
    },
    {
      id: 'th-multinomial',
      level: 1,
      title: '1.8 From the multinomial to the Poisson',
      blocks: [
        'n independent trials; type i comes out with probability λ_i/n, for i = 1, ..., r. With probability 1 - Λ/n, where Λ = λ_1 + ... + λ_r, none of these types comes out. Keeping λ fixed means that the expected counts λ_i stay the same while n grows: many trials, rare events.',
        { formula: 's = x_1 + ... + x_r\nP_n(x) = n!/(x_1! ... x_r! (n - s)!) · Π_i (λ_i/n)^(x_i) · (1 - Λ/n)^(n - s)\n       = Π_i λ_i^(x_i)/x_i!  ·  A · B · C\nA = (1 - 1/n)(1 - 2/n) ... (1 - (s - 1)/n)  →  1\nB = (1 - Λ/n)^n                             →  e^(-Λ)\nC = (1 - Λ/n)^(-s)                          →  1\nP_n(x)  →  e^(-Λ) Π_i λ_i^(x_i)/x_i!  =  Π_i e^(-λ_i) λ_i^(x_i)/x_i!' },
        'A has s - 1 factors, a number that does not grow with n, and each tends to 1. B is the classical limit of e. C is a fixed power of something that tends to 1. The last step shares e^(-Λ) among the types.',
        'The limit is a product of Poisson probabilities, one per type: in the limit the counts are Poisson(λ_i) and independent. For finite n they are not, their covariance is -λ_i λ_j/n, because a trial used by one type is lost for the others. With one type only it is the limit of the binomial. The count of "none of these" grows with n and has no Poisson limit: the theorem is about the rare types.',
        'The same with the generating function: E Π_i z_i^(N_i) = (1 + Σ_i λ_i (z_i - 1)/n)^n → Π_i e^(λ_i (z_i - 1)), which is that of independent Poisson variables.',
        "The probabilities converge one by one to a law that adds up to 1, so they converge for every event too (Scheffé's lemma).",
      ],
    },
    {
      id: 'th-distance',
      level: 1,
      title: '1.9 How close the Poisson is, and the converse',
      blocks: [
        'The total variation is the largest difference between the probabilities that two laws give to the same event: TV = max_A |P(A) - Q(A)| = (1/2) Σ_x |P(x) - Q(x)|. Here the ratio of the two laws depends only on the total s, so TV is the distance between Bin(n, Λ/n) and Poisson(Λ), however many the types are.',
        { formula: 'TV ≤ Λ²/n                     Le Cam, 1960\nTV ≤ (1 - e^(-Λ)) Λ/n         Barbour and Hall, 1984\nTV ≈ E|(N - Λ)² - N|/(4n)     for large n, N ~ Poisson(Λ)' },
        "Proof of Le Cam's bound. A Bernoulli(p) and a Poisson(p) can be built on the same experiment so that they differ with probability p(1 - e^(-p)) ≤ p². With n independent pairs and p = Λ/n, the two sums differ with probability at most n p² = Λ²/n. TV never exceeds the probability that two variables with those laws differ.",
        'On the page, with λ = (2, 1) and n = 10, TV = 0.0864 (bounds 0.285 and 0.900); with n = 1,000 it is 0.000752. On samples of 2,500 pairs of counts the chi-square test rejects the two Poisson in 100.0% of the cases with n = 10, in 28.5% with n = 30, in 5.0% with n = 100: from there on the data do not see the difference.',
        'Converse: if N_1, ..., N_r are independent Poisson(λ_i), then given the total s they are multinomial with s trials and probabilities λ_i/Λ. Dividing the product of the Poisson probabilities by that of the total, which is Poisson(Λ), the exponentials cancel and s!/(x_1! ... x_r!) Π_i (λ_i/Λ)^(x_i) is left.',
        'Use: the attacks counted by type in the logs of a server are almost independent Poisson variables, if every request is an attack on its own. The SSH scans are not like that: the variance of the daily counts is 14,921 times the mean, because the addresses come in groups.',
      ],
    },
    {
      id: 'th-markov',
      level: 1,
      title: '1.10 Markov and Chebyshev',
      blocks: [
        { formula: 'Markov.  X ≥ 0, a > 0:   P(X ≥ a) ≤ E X/a\n  E X = Σ_i x_i p_i  ≥  Σ_(i: x_i ≥ a) x_i p_i  ≥  a Σ_(i: x_i ≥ a) p_i = a P(X ≥ a)\n\nChebyshev.  finite mean μ and variance σ², ε > 0:   P(|X - μ| ≥ ε) ≤ σ²/ε²\n  Markov on Y = (X - μ)²:   P(|X - μ| ≥ ε) = P(Y ≥ ε²) ≤ E Y/ε² = σ²/ε²' },
        'In Markov the first step drops terms that are not negative, and this is where X ≥ 0 is needed. The second puts the smaller a in the place of each x_i. Without X ≥ 0 it is false: if X is -1 or 1 with probability 1/2 the mean is 0, but P(X ≥ 1) = 1/2.',
        'With ε = kσ Chebyshev reads P(|X - μ| ≥ kσ) ≤ 1/k²: at most 25% beyond 2 standard deviations, at most 11.1% beyond 3. For k ≤ 1 it says nothing.',
        'The drawing of Markov: for X ≥ 0 the mean is the area under the curve t → P(X ≥ t). The rectangle of base a and height P(X ≥ a) lies under that curve, so a P(X ≥ a) ≤ E X.',
        'Equality. Markov: X takes only the values 0 and a, with P(X = a) = E X/a. Chebyshev: probability 1/(2k²) on μ - kσ and on μ + kσ, the rest on μ. So, knowing only the mean and the variance, no better bound exists.',
        'Consequence, the weak law of large numbers: the mean of n independent values has variance σ²/n, so P(|X̄ - μ| ≥ ε) ≤ σ²/(nε²) → 0.',
      ],
    },
    {
      id: 'th-continuous',
      level: 1,
      title: '1.11 Continuous laws, and the proof for every law',
      blocks: [
        'With a density the proofs are the same, with integrals in the place of the sums.',
        { formula: 'E X = ∫_0^∞ x f(x) dx  ≥  ∫_a^∞ x f(x) dx  ≥  a ∫_a^∞ f(x) dx = a P(X ≥ a)\nσ² = ∫ (x - μ)² f(x) dx  ≥  ∫_(|x - μ| ≥ ε) (x - μ)² f(x) dx  ≥  ε² P(|X - μ| ≥ ε)\n\nevery law:   a 1{X ≥ a} ≤ X   →   a P(X ≥ a) ≤ E X' },
        'The last line needs neither a density nor a list of values. The indicator 1{X ≥ a} is 1 when X ≥ a, and then a ≤ X; otherwise it is 0, and 0 ≤ X. The mean keeps the inequality, and the mean of the indicator is P(X ≥ a). It holds for discrete, continuous and mixed laws.',
        'How much is wasted depends on the tails. At 5 standard deviations from the mean Chebyshev gives 1/25: it is 69,771 times the true probability for a normal law, 7.9 times for the Pareto law of the page, which has heavy tails. A bound that holds for heavy tails too cannot be tight with light ones.',
      ],
    },
    {
      id: 'th-tighter',
      level: 1,
      title: '1.12 Tighter inequalities, and the threshold of an alarm',
      blocks: [
        { formula: 'Cantelli, one side:            P(X - μ ≥ kσ) ≤ 1/(1 + k²)\nChernoff, for every s > 0:     P(X ≥ a) ≤ e^(-sa) E e^(sX)\n                               normal law: P(X - μ ≥ kσ) ≤ e^(-k²/2)\nGauss, one peak at ν:          P(|X - ν| ≥ kτ) ≤ 4/(9k²),   τ² = E(X - ν)²\nVysochanskij-Petunin:          P(|X - μ| ≥ kσ) ≤ 4/(9k²),   one peak, k ≥ √(8/3)' },
        'The first two are Markov again. Cantelli: apply it to (X - μ + u)² and choose the best u, which is σ²/ε. Chernoff: apply it to e^(sX) and choose the best s. For Gauss, a density with one peak is a mixture of uniform densities that start from the peak; the bound holds for each of them, then one takes the mean.',
        'At 3 standard deviations Chebyshev gives 0.111, one peak 0.0494, the normal law 0.00270. To promise at most 1% Chebyshev needs 10.0 standard deviations, one peak 6.7, the normal law 2.6. Who assumes more can promise more, and the promise holds only if the assumption is true.',
        {
          table: {
            cols: ['Rule, for at most 5% of alarms', 'Threshold (first year)', 'Alarms in the second year'],
            rows: [
              ['Markov, m/α', '290,416', '0'],
              ['Chebyshev, m + s/√α', '102,796', '0'],
              ['Cantelli, m + s √(1/α - 1)', '100,560', '0'],
              ['One peak, m + 2s/(3√α)', '73,371', '0'],
              ['Normal', '46,988', '3'],
              ['Lognormal', '24,258', '52'],
              ['Quantile of the first year', '21,277', '76'],
            ],
          },
        },
        'The promise is 18 alarms out of 365 at most. The cautious rules never ring. The tight ones break the promise, because the second year does not follow the law of the first: the inequalities hold for every law, but the law must stay the same.',
      ],
    },
    {
      id: 'th-outline',
      level: 0,
      title: '2. Presentation outline (about 5 minutes)',
      blocks: [
        {
          outline: [
            { time: '0:00', title: 'The assignment', text: 'Three parts: two new processes from the previous simulation, the Poisson law as the limit of the multinomial, the inequalities of Markov and Chebyshev.' },
            { time: '0:20', title: 'One line of the loop changes', text: 'Poisson, random walk, Brownian motion: the same loop with another increment. Why √Δt: the variances of t/Δt steps must add up to t.' },
            { time: '0:50', title: 'Geometric Brownian motion', text: 'The logarithm and the squares that do not vanish: S_t = S_0 exp((μ - σ²/2) t + σ W_t). Mean 122.14, median 88.69: the mean grows while the typical path falls.' },
            { time: '1:30', title: 'Ornstein-Uhlenbeck', text: 'The integrating factor; normal, variance that stops at σ²/(2θ) = 400, deviations that halve every 0.347.' },
            { time: '2:00', title: 'The trajectories compared', text: 'The same noise in both, with a push: GBM keeps it, OU forgets it. Variances 13,374 and 400. On real data: the SSH scans come back (t = -11.26), the price of Ethereum does not show it (t = -1.38).' },
            { time: '2:50', title: 'From the multinomial to the Poisson', text: 'The formula in three factors, A → 1, B → e^(-Λ), C → 1; the limit is a product, so the counts are independent. The distance falls like 1/n: 0.0864 with n = 10, 0.000752 with n = 1,000.' },
            { time: '3:40', title: 'Markov and Chebyshev', text: 'Markov in two steps, Chebyshev as Markov on (X - μ)²; the laws that reach the bounds. Continuous laws with integrals, every law with a 1{X ≥ a} ≤ X.' },
            { time: '4:30', title: 'What they are worth', text: 'The alarm on the scans: the threshold of Chebyshev never rings in the second year, the quantile of the first year rings 76 times instead of 18. Conclusion, 63 of 63 checks.' },
          ],
        },
        { note: 'Numbers to remember: GBM at time 4, mean 122.14, median 88.69, below the start 56.0%; OU, variance 400, half-life 0.347; variance of GBM 13,374; rejections over 200 simulations 4.5% and 6.5%; Dickey-Fuller threshold -2.87, scans -11.26, Ethereum -1.38; TV 0.0864 with n = 10, 0.000752 with n = 1,000; at 3 standard deviations 0.111 (Chebyshev), 0.0494 (one peak), 0.00270 (normal); thresholds 102,796 (Chebyshev) and 21,277 (quantile), alarms 0 and 76 against 18.' },
      ],
    },
    {
      id: 'th-questions',
      level: 0,
      title: '3. Likely questions',
      blocks: [
        {
          qa: [
            { q: 'What did you change in the previous simulation?', a: 'Only the increment. The loop x_(i+1) = x_i + Δx_i stays the same: the Poisson process adds 1 with probability λΔt, GBM adds μ x Δt + σ x √Δt ε, OU adds θ (m - x) Δt + σ √Δt ε, with ε normal and new at every step. For the final results the page uses the exact step of each process, so that there is no error due to Δt.' },
            { q: 'Why does the noise have √Δt and not Δt?', a: 'The variances of independent steps add up. In a time t there are t/Δt steps: with size √Δt the total variance is t for every grid. With size Δt it would be tΔt, which tends to 0: refining the grid the noise would disappear. With a fixed size it would diverge.' },
            { q: 'Solve the equation of geometric Brownian motion. Where does -σ²/2 come from?', a: 'Take the logarithm: ln(1 + u) = u - u²/2 + ..., with u = μΔt + σ√Δt ε. The terms u add up to μt + σW_t. The terms u² contain σ²Δt ε², whose sum tends to σ²t by the law of large numbers. So ln S_t = ln S_0 + (μ - σ²/2) t + σ W_t. For a function with a derivative the squares would vanish, and -σ²/2 would not be there.' },
            { q: 'How can the mean grow while most paths fall?', a: 'The mean grows at μ = 0.05, the median at μ - σ²/2 = -0.03. The lognormal law has a long tail on the right: a few very high paths pull the mean up to 122.14, while half of the paths are below 88.69.' },
            { q: 'Solve the Ornstein-Uhlenbeck equation.', a: 'Let Y = e^(θt)(X - m). Then dY = θ e^(θt)(X - m) dt + e^(θt) dX = σ e^(θt) dW: the terms with θ cancel. Integrating and dividing by e^(θt), X_t = m + (x_0 - m) e^(-θt) + σ ∫_0^t e^(-θ(t-s)) dW_s. It is normal, with variance σ²(1 - e^(-2θt))/(2θ), which tends to σ²/(2θ).' },
            { q: 'What is the difference between the two kinds of trajectory?', a: 'GBM multiplies: it stays positive, a push stays in it for ever, its variance keeps growing and it has no stationary law. OU comes back: it moves around a level, forgets a push like e^(-θt), and its variance stops at σ²/(2θ). On the page, with the same noise, the difference comes only from the equation.' },
            { q: 'Is your simulation exact? What would Euler-Maruyama do?', a: 'It is exact: each step uses the law of the solution. Euler-Maruyama keeps the coefficients fixed during a step, and its strong error falls like √Δt on GBM and like Δt on OU. Milstein has order 1 on GBM too. On the page, doubling the steps divides the error by 1.414, 2.001 and 2.000.' },
            { q: 'One of your tests rejects a true hypothesis. Is the simulation wrong?', a: 'No. At the 5% level a true hypothesis is rejected once in twenty, and the first draw of OU is one of those (p = 0.0167). What counts is the share over many repetitions: 4.5% and 6.5% over 200, in line with 5%.' },
            { q: 'Given a series, how do you decide between GBM and OU?', a: "On a grid both are y_(i+1) = c + b y_i + e_i, with b = 1 or b < 1. Dickey and Fuller's test uses the t of b - 1, with its own law: the 5% threshold is -2.87, not -1.64, because under the null hypothesis y is a random walk. The scans give t = -11.26, so they come back; Ethereum -1.38, so the walk is not rejected. It is not proved either." },
            { q: 'Show that the Poisson is the limit of the multinomial.', a: 'With probabilities λ_i/n and s = Σ x_i, the multinomial probability is Π λ_i^(x_i)/x_i! times three factors: (1 - 1/n) ... (1 - (s - 1)/n) → 1, (1 - Λ/n)^n → e^(-Λ), (1 - Λ/n)^(-s) → 1. The limit is e^(-Λ) Π λ_i^(x_i)/x_i!, that is Π e^(-λ_i) λ_i^(x_i)/x_i!.' },
            { q: 'Why do the counts become independent?', a: 'Because the limit of the joint probability is a product of factors, each with one count only. For finite n the covariance is -λ_i λ_j/n: a trial used by one type is lost for the others. With very many trials the ones used are a negligible part, and the covariance tends to 0.' },
            { q: 'The multinomial probabilities must add up to 1. How can they all be λ_i/n?', a: 'They cannot: there is also the outcome "none of these types", with probability 1 - Λ/n. Its count is n minus all the others and has no Poisson limit. The theorem is about the rare types, each with a fixed expected count.' },
            { q: 'How good is the approximation for a finite n?', a: 'The total variation is at most Λ²/n (Le Cam), and better (1 - e^(-Λ))Λ/n (Barbour and Hall). It depends only on Λ and n, not on the number of types. With Λ = 3 it is 0.0864 for n = 10 and 0.000752 for n = 1,000.' },
            { q: "Prove Markov's inequality.", a: 'Let X ≥ 0 and a > 0. Always a 1{X ≥ a} ≤ X: if X ≥ a it says a ≤ X, otherwise 0 ≤ X. Taking the mean, a P(X ≥ a) ≤ E X. In the discrete case it is E X = Σ x_i p_i ≥ Σ_(x_i ≥ a) x_i p_i ≥ a P(X ≥ a).' },
            { q: "Prove Chebyshev's inequality.", a: 'Apply Markov to Y = (X - μ)², which is never negative and has mean σ², with threshold ε²: P(|X - μ| ≥ ε) = P(Y ≥ ε²) ≤ σ²/ε². X itself may be negative. With ε = kσ the bound is 1/k².' },
            { q: 'Do the proofs hold for continuous distributions?', a: 'Yes. With a density f the sums become integrals: E X ≥ ∫_a^∞ x f(x) dx ≥ a ∫_a^∞ f(x) dx = a P(X ≥ a). The proof with the indicator needs neither a density nor a list of values, so it covers every law, mixed ones included.' },
            { q: 'Can the bounds be improved?', a: 'Not knowing only the mean and the variance: the law on 0 and a reaches Markov, the law on μ - kσ, μ, μ + kσ reaches Chebyshev. Knowing more, yes: 1/(1 + k²) on one side (Cantelli), 4/(9k²) with one peak, e^(-k²/2) for the normal law (Chernoff).' },
            { q: 'What are they useful for in security?', a: 'For the threshold of an alarm when the law is not known. Chebyshev with α = 5% gives m + s/√α: on the scans 102,796 addresses, and no alarm in the second year. The quantile of the past, 21,277, gives 76 alarms instead of 18, because the second year is different. The bound is cautious, and it holds as long as mean and variance stay the same.' },
            { q: 'How did you check the numbers?', a: "63 checks against independent references: the generators against their C code, the simulations against a Python port, the moments, the errors and the distances against mpmath, the estimates against NumPy and SciPy, the p-values of Kolmogorov and Smirnov against Steck's determinant, the discrete laws against exact fractions." },
          ],
        },
      ],
    },
  ],
};

const it = {
  intro: [
    "Questa pagina raccoglie la teoria dietro all'Homework #10, per studiarla e spiegarla alla cattedra: i due processi che nascono cambiando una riga della simulazione precedente, il moto browniano geometrico (GBM) e il processo di Ornstein-Uhlenbeck (OU); la legge di Poisson come limite della multinomiale; le disuguaglianze di Markov e di Chebyshev, con l'estensione alle leggi continue. In parte ripete apposta la pagina dell'homework.",
    "La sezione 1 è la teoria, la 2 una scaletta per presentare l'homework in circa cinque minuti, la 3 le domande probabili, con risposte brevi che restano chiuse: provate prima a rispondere, poi apritele. Le sezioni partono chiuse sotto il riassunto; un clic sul titolo, o l'indice, le apre. I numeri sono quelli della pagina dell'homework con i valori iniziali: GBM con S_0 = 100, μ = 0,05, σ = 0,4; OU con x_0 = 180, m = 100, θ = 2, σ = 40; 2.000 traiettorie fino al tempo 4, seme 2026.",
  ],
  summary: [
    'Il ciclo della simulazione è sempre x_(i+1) = x_i + Δx_i, e cambia solo l\'incremento. Poisson: Δx = 1 con probabilità λΔt. Moto browniano: Δx = √Δt ε. GBM: Δx = μ x Δt + σ x √Δt ε. OU: Δx = θ (m - x) Δt + σ √Δt ε.',
    'Moto browniano: W_0 = 0, incrementi indipendenti, W_t - W_s ~ N(0, t - s), traiettorie continue. È il limite della passeggiata aleatoria divisa per √n. La somma dei quadrati dei passi tende a t: è la regola (dW)² = dt.',
    'GBM: S_t = S_0 exp((μ - σ²/2) t + σ W_t), lognormale e sempre positivo. La media è S_0 e^(μt), la mediana S_0 e^((μ - σ²/2) t): la traiettoria tipica cresce a μ - σ²/2, non a μ.',
    'OU: X_t = m + (x_0 - m) e^(-θt) + σ ∫_0^t e^(-θ(t-s)) dW_s, normale. La varianza si ferma a σ²/(2θ), e uno scarto si dimezza ogni ln 2/θ.',
    "A confronto: nel GBM una spinta resta per sempre, in proporzione, e la varianza continua a crescere; nell'OU la spinta svanisce come e^(-θt). Al tempo 4 le varianze sono 13.374 e 400.",
    "A passi: Eulero-Maruyama ha ordine forte 1/2 sul GBM e 1 sull'OU, Milstein ha ordine 1. La pagina usa i passi esatti, giusti per ogni Δt.",
    'Multinomiale con tipi rari: P(N_1 = x_1, ..., N_r = x_r) → Π_i e^(-λ_i) λ_i^(x_i)/x_i!. Il limite è un prodotto, quindi i conteggi diventano Poisson indipendenti. La distanza scende come 1/n ed è al più Λ²/n (Le Cam), con Λ la somma dei λ_i.',
    'Markov: per X ≥ 0, P(X ≥ a) ≤ E X/a. La dimostrazione per ogni legge sta in una riga: a 1{X ≥ a} ≤ X, poi si prende la media.',
    'Chebyshev: P(|X - μ| ≥ kσ) ≤ 1/k². È Markov per (X - μ)². Alcune leggi raggiungono i due limiti, quindi non si possono migliorare senza sapere altro sulla legge.',
  ],
  sections: [
    { id: 'th-theory', level: 0, title: '1. Teoria' },
    {
      id: 'th-brownian',
      level: 1,
      title: '1.1 Dalla simulazione precedente al moto browniano',
      blocks: [
        "La simulazione dell'Homework #9 costruiva il processo di Poisson su una griglia: a ogni passo Δt il conteggio aumenta di 1 con probabilità λΔt. La passeggiata dell'Homework #3 è lo stesso ciclo, con passi +1 e -1. Per avere un processo nuovo cambia solo l'incremento.",
        { formula: 'ciclo:                  x_(i+1) = x_i + Δx_i,   ε ~ N(0, 1) nuovo a ogni passo\nPoisson:                Δx = 1 con probabilità λΔt, altrimenti 0\npasseggiata aleatoria:  Δx = ±√Δt, con probabilità 1/2 ciascuno\nmoto browniano:         Δx = √Δt ε\nGBM:                    Δx = μ x Δt + σ x √Δt ε\nOU:                     Δx = θ (m - x) Δt + σ √Δt ε' },
        'Perché √Δt: in un tempo t ci sono t/Δt passi indipendenti, e le loro varianze si sommano. Con passi di ampiezza √Δt la varianza totale è t, qualunque sia Δt. Con passi di ampiezza Δt sarebbe t Δt, che svanisce affinando la griglia: il caso sparirebbe.',
        'Definizione del moto browniano W: W_0 = 0, incrementi indipendenti su intervalli disgiunti, W_t - W_s ~ N(0, t - s) per s < t, traiettorie continue. La passeggiata con n passi per unità di tempo, divisa per √n, converge a W: a ogni istante fissato per il teorema del limite centrale, come traiettoria intera per il teorema di Donsker (1951). Lo stesso vale per il processo di Poisson di intensità n senza la sua media, (N_t - nt)/√n.',
        'Variazione quadratica: Σ (ΔW)² sui passi fino a t ha media t e varianza 2tΔt, quindi tende a t. Per una funzione derivabile la stessa somma tende a 0. È la regola (dW)² = dt. Gli incrementi divisi per Δt sono di ordine 1/√Δt, che diverge: le traiettorie sono continue ma non hanno derivata.',
        'Sulla pagina, con 25 salti per unità di tempo, la distanza da N(0, 1) al tempo 1 è 0,0793 per la passeggiata e 0,0529 per il processo di Poisson, e scende come 1/√n. Le somme dei quadrati dei salti sono 1, 1,160 e 1,012 (passeggiata, Poisson, moto browniano).',
      ],
    },
    {
      id: 'th-gbm',
      level: 1,
      title: '1.2 Il moto browniano geometrico',
      blocks: [
        "Equazione: dS = μ S dt + σ S dW. A ogni istante la variazione è proporzionale al valore: è il modello di una quantità che si muove per percentuali, come un prezzo. La soluzione viene dal logaritmo.",
        { formula: 'ln S_(i+1) - ln S_i = ln(1 + u_i) = u_i - u_i²/2 + ...,   u_i = μ Δt + σ √Δt ε_i\nΣ u_i  →  μ t + σ W_t,      Σ u_i²  →  σ² t\nS_t = S_0 exp((μ - σ²/2) t + σ W_t)' },
        'È la formula di Itô per il logaritmo: d(ln S) = dS/S - (1/2)(dS)²/S², con (dS)² = σ² S² dt. Il termine -σ²/2 viene dai quadrati degli incrementi. Per una funzione derivabile svanirebbero; qui sommano a σ² t.',
        'ln S_t è normale con media ln S_0 + (μ - σ²/2) t e varianza σ² t. Quindi S_t è lognormale: sempre positivo, con una coda lunga a destra.',
        { formula: 'media      E S_t = S_0 e^(μt)\nmediana    S_0 e^((μ - σ²/2) t)\nvarianza   S_0² e^(2μt) (e^(σ² t) - 1)\n           da E e^(aZ) = e^(a²/2) per Z ~ N(0, 1)' },
        'La media e la traiettoria tipica possono andare in direzioni opposte. Qui μ - σ²/2 = -0,03: al tempo 4 la media è 122,14, la mediana 88,69, e il 56,0% delle traiettorie finisce sotto il valore di partenza. Poche traiettorie molto alte tirano su la media.',
        'Passo esatto: S(t + Δt) = S(t) exp((μ - σ²/2) Δt + σ √Δt ε), giusto per ogni Δt. Sui 2.000 valori finali il test di Kolmogorov-Smirnov contro la lognormale esatta dà D = 0,0250, p = 0,163.',
      ],
    },
    {
      id: 'th-ou',
      level: 1,
      title: '1.3 Il processo di Ornstein-Uhlenbeck',
      blocks: [
        "Equazione: dX = θ (m - X) dt + σ dW. Più X è lontano dal livello m, più forte è il richiamo θ. Uhlenbeck e Ornstein (1930) lo usarono per la velocità di una particella in un fluido. La soluzione viene da un fattore integrante, come per un'equazione lineare ordinaria.",
        { formula: 'Y_t = e^(θt) (X_t - m)   →   dY = σ e^(θt) dW      (i due termini con θ si cancellano)\nX_t = m + (x_0 - m) e^(-θt) + σ ∫_0^t e^(-θ(t-s)) dW_s\nX_t ~ N( m + (x_0 - m) e^(-θt),  σ² (1 - e^(-2θt))/(2θ) )\nper t → ∞:   N(m, σ²/(2θ))\nCov(X_s, X_t) = e^(-θ(t-s)) Var X_s   per s ≤ t' },
        "Non c'è nessuna correzione come quella del GBM, perché e^(θt) non è casuale. L'integrale è il limite di somme di valori normali indipendenti, quindi è normale, e la sua varianza è la somma delle loro: σ² ∫_0^t e^(-2θ(t-s)) ds.",
        'La varianza si ferma perché due forze si equilibrano: il rumore aggiunge σ² per unità di tempo, il richiamo toglie 2θ volte la varianza. Sono uguali a σ²/(2θ), qui 400. Uno scarto si dimezza ogni ln 2/θ, grande o piccolo che sia: qui ogni 0,347 unità di tempo.',
        "Passo esatto, con a = e^(-θΔt): X(t + Δt) = m + a (X(t) - m) + √(σ² (1 - a²)/(2θ)) ε. Su una griglia l'OU è un'autoregressione di ordine 1.",
        "Sulla pagina il test sui 2.000 valori finali rifiuta, anche se la legge è giusta: D = 0,0345, p = 0,0167. Un solo p-value non decide. Su 200 simulazioni ripetute da 500 traiettorie i rifiuti sono il 4,5% per il GBM e il 6,5% per l'OU; con un 5% promesso, qualunque valore fra 2,0% e 8,0% è normale.",
      ],
    },
    {
      id: 'th-compare',
      level: 1,
      title: '1.4 I due processi a confronto',
      blocks: [
        {
          table: {
            cols: ['Che cosa', 'Browniano geometrico', 'Ornstein-Uhlenbeck'],
            rows: [
              ['Rumore', 'proporzionale al valore, σ S dW', 'costante, σ dW'],
              ['Valori possibili', 'solo positivi', 'anche negativi'],
              ['Legge al tempo t', 'lognormale', 'normale'],
              ['Media', 'S_0 e^(μt)', 'm + (x_0 - m) e^(-θt)'],
              ['Varianza', 'senza limite se 2μ + σ² > 0', 'si ferma a σ²/(2θ)'],
              ['Legge stazionaria', 'nessuna', 'N(m, σ²/(2θ))'],
              ['Effetto di una spinta', 'resta per sempre, in proporzione', 'svanisce come e^(-θt)'],
              ['Correlazione fra s e t', '√(s/t), per i logaritmi', 'circa e^(-θ(t-s))'],
              ['Difficile da stimare', 'la crescita μ', 'il richiamo θ'],
            ],
          },
        },
        "Sulla pagina, al tempo 4 la varianza è 13.374 per il GBM e 400 per l'OU. Fra il tempo 2 e il tempo 4 la correlazione è 0,707 per il GBM (sui logaritmi) e 0,018 per l'OU.",
        'In sicurezza: per una misura che ritorna al suo livello, come una latenza o le scansioni al giorno, un allarme a soglia fissa ha senso. Per una che vaga il livello non dice niente, e va guardata la grandezza della variazione.',
      ],
    },
    {
      id: 'th-steps',
      level: 1,
      title: '1.5 Quanto sbaglia una simulazione a passi',
      blocks: [
        "Quando il passo esatto non si conosce, si tengono fermi i coefficienti per la durata di un passo. Per dx = a(x) dt + b(x) dW, Eulero-Maruyama è x_(i+1) = x_i + a(x_i) Δt + b(x_i) ΔW_i. Milstein aggiunge (1/2) b(x_i) b'(x_i) (ΔW_i² - Δt).",
        "L'errore forte è √(E (X_T - Y_n)²), con lo stesso rumore per la soluzione esatta X_T e per quella a n passi, Y_n. Il metodo ha ordine p se l'errore scende come Δt^p.",
        "L'errore principale di un passo di Eulero è b b' (ΔW² - Δt)/2: media 0, deviazione standard proporzionale a Δt. Gli errori dei passi sono incorrelati, quindi si sommano le varianze: n passi danno n Δt² = T Δt, e la radice ha ordine 1/2. Milstein aggiunge proprio quel termine e arriva all'ordine 1. Nell'OU il rumore non dipende da x, quindi b' = 0: Eulero ha già ordine 1.",
        "Sulla pagina, da 512 a 1.024 passi l'errore si divide per 1,414 con Eulero sul GBM, per 2,000 con Milstein e per 2,001 con Eulero sull'OU. Per il GBM l'errore si conosce esattamente, perché ogni passo moltiplica per un fattore indipendente e le medie diventano potenze.",
        "Se conta solo la legge del valore finale (l'errore debole), Eulero ha ordine 1 anche sul GBM.",
        "Stabilità: sull'OU Eulero moltiplica lo scarto medio per 1 - θΔt a ogni passo, quindi serve θΔt < 2. Anche allora la varianza a cui si assesta, σ²/(2θ - θ²Δt), è troppo grande: con θ = 3, σ = 40 e Δt = 0,5 è 1.067 invece di 267.",
      ],
    },
    {
      id: 'th-recognize',
      level: 1,
      title: '1.6 Riconoscerli da una traiettoria',
      blocks: [
        "Osservati ogni Δt, i due processi sono lo stesso modello, y_(i+1) = c + b y_i + e_i: b = 1 per il logaritmo del GBM, b = e^(-θΔt) < 1 per l'OU. I minimi quadrati stimano c e b, e da lì θ = -ln(b)/Δt e m = c/(1 - b).",
        "Due cose sono difficili. La crescita del GBM ha errore standard σ/√T: dipende dalla durata, non da quante volte si guarda. Con σ = 0,4 all'anno servono 256 anni perché una crescita del 5% disti due errori standard da zero. E la stima di b è troppo bassa, in media di circa (1 + 3b)/n, quindi anche una passeggiata sembra ritornare.",
        "Test di Dickey e Fuller (1979). Ipotesi nulla: b = 1, un GBM. Alternativa: b < 1, un OU. La statistica è la t della pendenza nella regressione di y_(i+1) - y_i su y_i. Se b = 1 la variabile y_i è una passeggiata aleatoria, il teorema del limite centrale non si applica e t non segue la legge di Student: la soglia al 5% è -2,87, non -1,64. Con la soglia sbagliata si vedrebbe un ritorno che non c'è nel 46,4% dei casi.",
        "La potenza dipende da quanto è lunga l'osservazione in unità di 1/θ, non da quanti punti ha. Con una durata di 8/θ il test riconosce l'OU circa una volta su quattro; con 32/θ quasi sempre, nel 98,7% dei casi con 50 punti e nel 99,5% con 250.",
      ],
    },
    {
      id: 'th-series',
      level: 1,
      title: '1.7 Due serie vere',
      blocks: [
        'Due serie giornaliere di 730 giorni, dal 10 dicembre 2024 al 9 dicembre 2026, studiate sui logaritmi: gli indirizzi IP che hanno provato la porta 22 (SSH) dei sensori di DShield, e il prezzo di Ethereum in dollari.',
        {
          table: {
            cols: ['Quantità', 'Scansioni SSH', 'Prezzo di Ethereum'],
            rows: [
              ['b stimato', '0,7026', '0,9938'],
              ['t di Dickey e Fuller (soglia -2,87)', '-11,26', '-1,38'],
              ['p-value', '1,00 × 10^-4', '0,59'],
              ['Tempo di dimezzamento di uno scarto, giorni', '2,0', '111,1'],
              ['Variazioni incorrelate? p-value', '9,38 × 10^-17', '0,89'],
              ['Quadrati delle variazioni incorrelati? p-value', '5,29 × 10^-26', '0,0027'],
              ['Curtosi delle variazioni (normale: 3)', '26,5', '6,6'],
            ],
          },
        },
        'Le scansioni ritornano a un livello di circa 13.662 indirizzi al giorno, e uno scarto si dimezza in 2,0 giorni. Per il prezzo il GBM non è rifiutato, il che non lo dimostra: un ritorno molto lento sfuggirebbe al test.',
        'I due modelli sono approssimazioni. Le variazioni giornaliere del prezzo non mostrano correlazione, ma i loro quadrati sì: i giorni agitati arrivano a gruppi, mentre il GBM ha una volatilità costante. E tutte e due le serie hanno più giorni estremi di quanti ne preveda una legge normale.',
      ],
    },
    {
      id: 'th-multinomial',
      level: 1,
      title: '1.8 Dalla multinomiale alla Poisson',
      blocks: [
        'n prove indipendenti; il tipo i esce con probabilità λ_i/n, per i = 1, ..., r. Con probabilità 1 - Λ/n, dove Λ = λ_1 + ... + λ_r, non esce nessuno di questi tipi. Tenere fisso λ vuol dire che i conteggi attesi λ_i restano gli stessi mentre n cresce: tante prove, eventi rari.',
        { formula: 's = x_1 + ... + x_r\nP_n(x) = n!/(x_1! ... x_r! (n - s)!) · Π_i (λ_i/n)^(x_i) · (1 - Λ/n)^(n - s)\n       = Π_i λ_i^(x_i)/x_i!  ·  A · B · C\nA = (1 - 1/n)(1 - 2/n) ... (1 - (s - 1)/n)  →  1\nB = (1 - Λ/n)^n                             →  e^(-Λ)\nC = (1 - Λ/n)^(-s)                          →  1\nP_n(x)  →  e^(-Λ) Π_i λ_i^(x_i)/x_i!  =  Π_i e^(-λ_i) λ_i^(x_i)/x_i!' },
        "A ha s - 1 fattori, un numero che non cresce con n, e ciascuno tende a 1. B è il limite classico di e. C è una potenza fissa di qualcosa che tende a 1. L'ultimo passaggio distribuisce e^(-Λ) fra i tipi.",
        'Il limite è un prodotto di probabilità di Poisson, una per tipo: al limite i conteggi sono Poisson(λ_i) e indipendenti. Per n finito non lo sono, la loro covarianza è -λ_i λ_j/n, perché una prova usata da un tipo è persa per gli altri. Con un tipo solo è il limite della binomiale. Il conteggio di "nessuno di questi" cresce con n e non ha un limite di Poisson: il teorema parla dei tipi rari.',
        'Lo stesso con la funzione generatrice: E Π_i z_i^(N_i) = (1 + Σ_i λ_i (z_i - 1)/n)^n → Π_i e^(λ_i (z_i - 1)), che è quella di Poisson indipendenti.',
        'Le probabilità convergono una per una a una legge che somma a 1, quindi convergono anche per ogni evento (lemma di Scheffé).',
      ],
    },
    {
      id: 'th-distance',
      level: 1,
      title: '1.9 Quanto è vicina la Poisson, e il viceversa',
      blocks: [
        'La variazione totale è la più grande differenza fra le probabilità che due leggi danno allo stesso evento: TV = max_A |P(A) - Q(A)| = (1/2) Σ_x |P(x) - Q(x)|. Qui il rapporto fra le due leggi dipende solo dal totale s, quindi TV è la distanza fra Bin(n, Λ/n) e Poisson(Λ), quanti che siano i tipi.',
        { formula: 'TV ≤ Λ²/n                     Le Cam, 1960\nTV ≤ (1 - e^(-Λ)) Λ/n         Barbour e Hall, 1984\nTV ≈ E|(N - Λ)² - N|/(4n)     per n grande, N ~ Poisson(Λ)' },
        'Dimostrazione del limite di Le Cam. Una Bernoulli(p) e una Poisson(p) si possono costruire sullo stesso esperimento in modo che siano diverse con probabilità p(1 - e^(-p)) ≤ p². Con n coppie indipendenti e p = Λ/n, le due somme sono diverse con probabilità al più n p² = Λ²/n. TV non supera mai la probabilità che due variabili con quelle leggi siano diverse.',
        'Sulla pagina, con λ = (2; 1) e n = 10, TV = 0,0864 (limiti 0,285 e 0,900); con n = 1.000 è 0,000752. Su campioni di 2.500 coppie di conteggi il test chi-quadrato rifiuta le due Poisson nel 100,0% dei casi con n = 10, nel 28,5% con n = 30, nel 5,0% con n = 100: da lì in poi i dati non vedono la differenza.',
        'Viceversa: se N_1, ..., N_r sono Poisson(λ_i) indipendenti, dato il totale s sono multinomiali con s prove e probabilità λ_i/Λ. Dividendo il prodotto delle probabilità di Poisson per quella del totale, che è Poisson(Λ), gli esponenziali si cancellano e resta s!/(x_1! ... x_r!) Π_i (λ_i/Λ)^(x_i).',
        'Uso: gli attacchi contati per tipo nei registri di un server sono quasi Poisson indipendenti, se ogni richiesta è un attacco per conto suo. Le scansioni SSH non sono così: la varianza dei conteggi giornalieri è 14.921 volte la media, perché gli indirizzi arrivano a gruppi.',
      ],
    },
    {
      id: 'th-markov',
      level: 1,
      title: '1.10 Markov e Chebyshev',
      blocks: [
        { formula: 'Markov.  X ≥ 0, a > 0:   P(X ≥ a) ≤ E X/a\n  E X = Σ_i x_i p_i  ≥  Σ_(i: x_i ≥ a) x_i p_i  ≥  a Σ_(i: x_i ≥ a) p_i = a P(X ≥ a)\n\nChebyshev.  media μ e varianza σ² finite, ε > 0:   P(|X - μ| ≥ ε) ≤ σ²/ε²\n  Markov per Y = (X - μ)²:   P(|X - μ| ≥ ε) = P(Y ≥ ε²) ≤ E Y/ε² = σ²/ε²' },
        'In Markov il primo passaggio toglie termini non negativi, ed è qui che serve X ≥ 0. Il secondo mette il più piccolo a al posto di ogni x_i. Senza X ≥ 0 è falsa: se X vale -1 o 1 con probabilità 1/2 la media è 0, ma P(X ≥ 1) = 1/2.',
        'Con ε = kσ Chebyshev si legge P(|X - μ| ≥ kσ) ≤ 1/k²: al più il 25% oltre 2 deviazioni standard, al più l\'11,1% oltre 3. Per k ≤ 1 non dice niente.',
        "Il disegno di Markov: per X ≥ 0 la media è l'area sotto la curva t → P(X ≥ t). Il rettangolo di base a e altezza P(X ≥ a) sta sotto quella curva, quindi a P(X ≥ a) ≤ E X.",
        'Uguaglianza. Markov: X prende solo i valori 0 e a, con P(X = a) = E X/a. Chebyshev: probabilità 1/(2k²) su μ - kσ e su μ + kσ, il resto su μ. Quindi, conoscendo solo la media e la varianza, un limite migliore non esiste.',
        'Conseguenza, la legge debole dei grandi numeri: la media di n valori indipendenti ha varianza σ²/n, quindi P(|X̄ - μ| ≥ ε) ≤ σ²/(nε²) → 0.',
      ],
    },
    {
      id: 'th-continuous',
      level: 1,
      title: '1.11 Le leggi continue, e la dimostrazione per ogni legge',
      blocks: [
        'Con una densità le dimostrazioni restano le stesse, con gli integrali al posto delle somme.',
        { formula: 'E X = ∫_0^∞ x f(x) dx  ≥  ∫_a^∞ x f(x) dx  ≥  a ∫_a^∞ f(x) dx = a P(X ≥ a)\nσ² = ∫ (x - μ)² f(x) dx  ≥  ∫_(|x - μ| ≥ ε) (x - μ)² f(x) dx  ≥  ε² P(|X - μ| ≥ ε)\n\nogni legge:   a 1{X ≥ a} ≤ X   →   a P(X ≥ a) ≤ E X' },
        "L'ultima riga non ha bisogno né di una densità né di un elenco di valori. L'indicatrice 1{X ≥ a} vale 1 quando X ≥ a, e allora a ≤ X; altrimenti vale 0, e 0 ≤ X. La media conserva la disuguaglianza, e la media dell'indicatrice è P(X ≥ a). Vale per leggi discrete, continue e miste.",
        'Quanto si spreca dipende dalle code. A 5 deviazioni standard dalla media Chebyshev dà 1/25: è 69.771 volte la probabilità vera per una legge normale, 7,9 volte per la legge di Pareto della pagina, che ha code pesanti. Un limite che vale anche per le code pesanti non può essere stretto con quelle leggere.',
      ],
    },
    {
      id: 'th-tighter',
      level: 1,
      title: '1.12 Disuguaglianze più strette, e la soglia di un allarme',
      blocks: [
        { formula: 'Cantelli, un lato:             P(X - μ ≥ kσ) ≤ 1/(1 + k²)\nChernoff, per ogni s > 0:      P(X ≥ a) ≤ e^(-sa) E e^(sX)\n                               legge normale: P(X - μ ≥ kσ) ≤ e^(-k²/2)\nGauss, un picco in ν:          P(|X - ν| ≥ kτ) ≤ 4/(9k²),   τ² = E(X - ν)²\nVysochanskij-Petunin:          P(|X - μ| ≥ kσ) ≤ 4/(9k²),   un picco, k ≥ √(8/3)' },
        'Le prime due sono ancora Markov. Cantelli: si applica a (X - μ + u)² e si sceglie il migliore u, che è σ²/ε. Chernoff: si applica a e^(sX) e si sceglie il migliore s. Per Gauss, una densità con un solo picco è una mescolanza di densità uniformi che partono dal picco; il limite vale per ciascuna, poi si prende la media.',
        "A 3 deviazioni standard Chebyshev dà 0,111, un solo picco 0,0494, la legge normale 0,00270. Per promettere al più l'1% Chebyshev chiede 10,0 deviazioni standard, un solo picco 6,7, la normale 2,6. Chi assume di più può promettere di più, e la promessa vale solo se l'ipotesi è vera.",
        {
          table: {
            cols: ['Regola, per al più il 5% di allarmi', 'Soglia (primo anno)', 'Allarmi nel secondo anno'],
            rows: [
              ['Markov, m/α', '290.416', '0'],
              ['Chebyshev, m + s/√α', '102.796', '0'],
              ['Cantelli, m + s √(1/α - 1)', '100.560', '0'],
              ['Un solo picco, m + 2s/(3√α)', '73.371', '0'],
              ['Normale', '46.988', '3'],
              ['Lognormale', '24.258', '52'],
              ['Quantile del primo anno', '21.277', '76'],
            ],
          },
        },
        'La promessa è al più 18 allarmi su 365. Le regole prudenti non suonano mai. Quelle strette mancano la promessa, perché il secondo anno non segue la legge del primo: le disuguaglianze valgono per ogni legge, ma la legge deve restare la stessa.',
      ],
    },
    {
      id: 'th-outline',
      level: 0,
      title: '2. Scaletta della presentazione (circa 5 minuti)',
      blocks: [
        {
          outline: [
            { time: '0:00', title: 'La consegna', text: 'Tre parti: due processi nuovi dalla simulazione precedente, la Poisson come limite della multinomiale, le disuguaglianze di Markov e di Chebyshev.' },
            { time: '0:20', title: 'Cambia una riga del ciclo', text: 'Poisson, passeggiata aleatoria, moto browniano: lo stesso ciclo con un altro incremento. Perché √Δt: le varianze di t/Δt passi devono sommare a t.' },
            { time: '0:50', title: 'Il moto browniano geometrico', text: 'Il logaritmo e i quadrati che non svaniscono: S_t = S_0 exp((μ - σ²/2) t + σ W_t). Media 122,14, mediana 88,69: la media cresce mentre la traiettoria tipica scende.' },
            { time: '1:30', title: 'Ornstein-Uhlenbeck', text: 'Il fattore integrante; normale, varianza che si ferma a σ²/(2θ) = 400, scarti che si dimezzano ogni 0,347.' },
            { time: '2:00', title: 'Le traiettorie a confronto', text: "Lo stesso rumore in tutti e due, con una spinta: il GBM la conserva, l'OU la dimentica. Varianze 13.374 e 400. Sui dati veri: le scansioni SSH ritornano (t = -11,26), nel prezzo di Ethereum il ritorno non si vede (t = -1,38)." },
            { time: '2:50', title: 'Dalla multinomiale alla Poisson', text: 'La formula in tre fattori, A → 1, B → e^(-Λ), C → 1; il limite è un prodotto, quindi i conteggi sono indipendenti. La distanza scende come 1/n: 0,0864 con n = 10, 0,000752 con n = 1.000.' },
            { time: '3:40', title: 'Markov e Chebyshev', text: 'Markov in due passaggi, Chebyshev come Markov per (X - μ)²; le leggi che raggiungono i limiti. Le leggi continue con gli integrali, ogni legge con a 1{X ≥ a} ≤ X.' },
            { time: '4:30', title: 'Quanto valgono', text: "L'allarme sulle scansioni: la soglia di Chebyshev non suona mai nel secondo anno, il quantile del primo anno suona 76 volte invece di 18. Conclusione, 63 verifiche su 63." },
          ],
        },
        { note: "Numeri da ricordare: GBM al tempo 4, media 122,14, mediana 88,69, sotto la partenza 56,0%; OU, varianza 400, dimezzamento 0,347; varianza del GBM 13.374; rifiuti su 200 simulazioni 4,5% e 6,5%; soglia di Dickey-Fuller -2,87, scansioni -11,26, Ethereum -1,38; TV 0,0864 con n = 10, 0,000752 con n = 1.000; a 3 deviazioni standard 0,111 (Chebyshev), 0,0494 (un picco), 0,00270 (normale); soglie 102.796 (Chebyshev) e 21.277 (quantile), allarmi 0 e 76 contro 18." },
      ],
    },
    {
      id: 'th-questions',
      level: 0,
      title: '3. Domande probabili',
      blocks: [
        {
          qa: [
            { q: 'Che cosa avete cambiato nella simulazione precedente?', a: "Solo l'incremento. Il ciclo x_(i+1) = x_i + Δx_i resta lo stesso: il processo di Poisson aggiunge 1 con probabilità λΔt, il GBM aggiunge μ x Δt + σ x √Δt ε, l'OU aggiunge θ (m - x) Δt + σ √Δt ε, con ε normale e nuovo a ogni passo. Per i risultati finali la pagina usa il passo esatto di ogni processo, così non c'è nessun errore dovuto a Δt." },
            { q: 'Perché nel rumore c\'è √Δt e non Δt?', a: 'Le varianze dei passi indipendenti si sommano. In un tempo t ci sono t/Δt passi: con ampiezza √Δt la varianza totale è t per ogni griglia. Con ampiezza Δt sarebbe tΔt, che tende a 0: affinando la griglia il rumore sparirebbe. Con un\'ampiezza fissa divergerebbe.' },
            { q: "Risolvete l'equazione del moto browniano geometrico. Da dove viene -σ²/2?", a: "Si passa al logaritmo: ln(1 + u) = u - u²/2 + ..., con u = μΔt + σ√Δt ε. I termini u sommano a μt + σW_t. I termini u² contengono σ²Δt ε², la cui somma tende a σ²t per la legge dei grandi numeri. Quindi ln S_t = ln S_0 + (μ - σ²/2) t + σ W_t. Per una funzione derivabile i quadrati svanirebbero, e -σ²/2 non ci sarebbe." },
            { q: 'Come può crescere la media se quasi tutte le traiettorie scendono?', a: 'La media cresce a μ = 0,05, la mediana a μ - σ²/2 = -0,03. La lognormale ha una coda lunga a destra: poche traiettorie molto alte portano la media a 122,14, mentre metà delle traiettorie sta sotto 88,69.' },
            { q: "Risolvete l'equazione di Ornstein-Uhlenbeck.", a: 'Sia Y = e^(θt)(X - m). Allora dY = θ e^(θt)(X - m) dt + e^(θt) dX = σ e^(θt) dW: i termini con θ si cancellano. Integrando e dividendo per e^(θt), X_t = m + (x_0 - m) e^(-θt) + σ ∫_0^t e^(-θ(t-s)) dW_s. È normale, con varianza σ²(1 - e^(-2θt))/(2θ), che tende a σ²/(2θ).' },
            { q: 'Che differenza c\'è fra i due tipi di traiettoria?', a: "Il GBM moltiplica: resta positivo, una spinta gli resta per sempre, la sua varianza continua a crescere e non ha una legge stazionaria. L'OU ritorna: si muove attorno a un livello, dimentica una spinta come e^(-θt), e la sua varianza si ferma a σ²/(2θ). Sulla pagina, con lo stesso rumore, la differenza viene solo dall'equazione." },
            { q: 'La vostra simulazione è esatta? Che cosa farebbe Eulero-Maruyama?', a: "È esatta: ogni passo usa la legge della soluzione. Eulero-Maruyama tiene fermi i coefficienti durante un passo, e il suo errore forte scende come √Δt sul GBM e come Δt sull'OU. Milstein ha ordine 1 anche sul GBM. Sulla pagina, raddoppiando i passi l'errore si divide per 1,414, per 2,001 e per 2,000." },
            { q: 'Uno dei vostri test rifiuta un\'ipotesi vera. La simulazione è sbagliata?', a: "No. Al livello 5% un'ipotesi vera si rifiuta una volta su venti, e il primo sorteggio dell'OU è una di quelle (p = 0,0167). Conta la quota su molte ripetizioni: 4,5% e 6,5% su 200, in linea con il 5%." },
            { q: 'Data una serie, come si decide fra GBM e OU?', a: "Su una griglia sono tutti e due y_(i+1) = c + b y_i + e_i, con b = 1 o b < 1. Il test di Dickey e Fuller usa la t di b - 1, con la sua legge: la soglia al 5% è -2,87, non -1,64, perché sotto l'ipotesi nulla y è una passeggiata aleatoria. Le scansioni danno t = -11,26, quindi ritornano; Ethereum -1,38, quindi la passeggiata non è rifiutata. Non è nemmeno dimostrata." },
            { q: 'Mostrate che la Poisson è il limite della multinomiale.', a: 'Con probabilità λ_i/n e s = Σ x_i, la probabilità multinomiale è Π λ_i^(x_i)/x_i! per tre fattori: (1 - 1/n) ... (1 - (s - 1)/n) → 1, (1 - Λ/n)^n → e^(-Λ), (1 - Λ/n)^(-s) → 1. Il limite è e^(-Λ) Π λ_i^(x_i)/x_i!, cioè Π e^(-λ_i) λ_i^(x_i)/x_i!.' },
            { q: 'Perché i conteggi diventano indipendenti?', a: 'Perché il limite della probabilità congiunta è un prodotto di fattori, ciascuno con un solo conteggio. Per n finito la covarianza è -λ_i λ_j/n: una prova usata da un tipo è persa per gli altri. Con tantissime prove quelle usate sono una parte trascurabile, e la covarianza tende a 0.' },
            { q: 'Le probabilità della multinomiale devono sommare a 1. Come possono essere tutte λ_i/n?', a: 'Non possono: c\'è anche l\'esito "nessuno di questi tipi", con probabilità 1 - Λ/n. Il suo conteggio è n meno tutti gli altri e non ha un limite di Poisson. Il teorema parla dei tipi rari, ciascuno con un conteggio atteso fisso.' },
            { q: "Quanto è buona l'approssimazione per n finito?", a: 'La variazione totale è al più Λ²/n (Le Cam), e meglio (1 - e^(-Λ))Λ/n (Barbour e Hall). Dipende solo da Λ e da n, non dal numero dei tipi. Con Λ = 3 è 0,0864 per n = 10 e 0,000752 per n = 1.000.' },
            { q: 'Dimostrate la disuguaglianza di Markov.', a: 'Siano X ≥ 0 e a > 0. Vale sempre a 1{X ≥ a} ≤ X: se X ≥ a dice a ≤ X, altrimenti 0 ≤ X. Prendendo la media, a P(X ≥ a) ≤ E X. Nel caso discreto è E X = Σ x_i p_i ≥ Σ_(x_i ≥ a) x_i p_i ≥ a P(X ≥ a).' },
            { q: 'Dimostrate la disuguaglianza di Chebyshev.', a: 'Si applica Markov a Y = (X - μ)², che non è mai negativa e ha media σ², con soglia ε²: P(|X - μ| ≥ ε) = P(Y ≥ ε²) ≤ σ²/ε². X invece può essere negativa. Con ε = kσ il limite è 1/k².' },
            { q: 'Le dimostrazioni valgono per le leggi continue?', a: "Sì. Con una densità f le somme diventano integrali: E X ≥ ∫_a^∞ x f(x) dx ≥ a ∫_a^∞ f(x) dx = a P(X ≥ a). La dimostrazione con l'indicatrice non ha bisogno né di una densità né di un elenco di valori, quindi copre ogni legge, anche quelle miste." },
            { q: 'I limiti si possono migliorare?', a: 'Non conoscendo solo la media e la varianza: la legge su 0 e a raggiunge Markov, la legge su μ - kσ, μ, μ + kσ raggiunge Chebyshev. Sapendo di più, sì: 1/(1 + k²) da un lato solo (Cantelli), 4/(9k²) con un solo picco, e^(-k²/2) per la legge normale (Chernoff).' },
            { q: 'A che cosa servono in sicurezza?', a: "Per la soglia di un allarme quando la legge non si conosce. Chebyshev con α = 5% dà m + s/√α: sulle scansioni 102.796 indirizzi, e nessun allarme nel secondo anno. Il quantile del passato, 21.277, dà 76 allarmi invece di 18, perché il secondo anno è diverso. Il limite è prudente, e vale finché media e varianza restano le stesse." },
            { q: 'Come avete verificato i numeri?', a: '63 verifiche contro riferimenti indipendenti: i generatori contro il loro codice C, le simulazioni contro una riscrittura in Python, i momenti, gli errori e le distanze contro mpmath, le stime contro NumPy e SciPy, i p-value di Kolmogorov e Smirnov contro il determinante di Steck, le leggi discrete contro le frazioni esatte.' },
          ],
        },
      ],
    },
  ],
};

const THEORY = { collapsed: true, en, it };
export default THEORY;
