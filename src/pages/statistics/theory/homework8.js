// src/pages/statistics/theory/homework8.js
// La teoria dietro all'Homework #8: covarianza e correlazione, la geometria
// di r (un coseno, Cauchy-Schwarz), correlazione, dipendenza e causalita',
// la legge di r nel campione (Fisher, il test t, la z), le correlazioni di
// rango, il problema dei minimi quadrati risolto con le derivate e
// completando i quadrati, le due rette di regressione e r come media
// geometrica dei coefficienti, la scomposizione della varianza, l'inferenza
// sulla retta, la regressione verso la media, il calcolo numerico corretto
// e la correlazione nella sicurezza (NSL-KDD, la correlation power
// analysis). Poi la scaletta per presentarlo e le domande probabili, in
// inglese e in italiano. I numeri citati sono quelli della pagina
// dell'homework con i valori iniziali (NSL-KDD in logaritmo, seme 2026,
// sigma = 4 e 1.000 tracce per l'attacco).

const en = {
  intro: [
    'This page collects the theory behind Homework #8, so that it can be studied and explained at the desk: covariance and correlation, the geometry of r, what correlation does and does not say, its law in the sample, the rank correlations, the least squares problem and its two solutions, the two regression lines and the identity that makes r the geometric mean of the regression coefficients, the decomposition of the variance, inference on the line, regression towards the mean, how to compute all this without losing digits, and how correlation is used in security, from redundant features to correlation power analysis. Some of it repeats the homework page on purpose.',
    'Section 1 is the theory, section 2 an outline for presenting the homework in about five minutes, section 3 the questions the professor is likely to ask, with short answers to say aloud. The answers stay closed: try to answer first, then open them. The sections start closed too: the summary below gives the essentials, and a click on a title, or the index, opens a section. The numbers quoted are those of the homework page with its initial values: log10(1 + src_bytes) and log10(1 + dst_bytes) on the 22,544 connections of the NSL-KDD test set, Galton\'s 928 families, Anscombe\'s quartet, seed 2026, and for the attack sigma = 4 with 1,000 traces.',
  ],
  summary: [
    'r = Sxy/√(Sxx Syy) = Cov(X, Y)/(s_X s_Y): a pure number in [-1, 1], unchanged by shifts and positive scalings. It is the cosine of the angle between the centred vectors, so |r| ≤ 1 is Cauchy-Schwarz and |r| = 1 means the points lie on a line.',
    'r measures linear association only: Y = X² on symmetric X has r = 0; Anscombe\'s four sets share r = 0.816; on the raw bytes of NSL-KDD r = 0.054 while Spearman is 0.605. Independence implies r = 0, not the converse; correlation is not causation.',
    'Least squares: F(a, b) = Σ (y_i - a - b x_i)² = n (ȳ - a - b x̄)² + Sxx (b - b̂)² + Syy (1 - r²). The unique minimum is b̂ = Sxy/Sxx, â = ȳ - b̂ x̄, and F_min = Syy (1 - r²). The normal equations and the positive definite Hessian (determinant 4 n Sxx) give the same answer.',
    'Two lines: Y on X with slope byx = Sxy/Sxx = r s_Y/s_X, X on Y with bxy = Sxy/Syy = r s_X/s_Y. Both pass through (x̄, ȳ); they coincide for |r| = 1 and are horizontal and vertical for r = 0.',
    'byx · bxy = Sxy²/(Sxx Syy) = r², so r = sign(Sxy) √(byx · bxy): r is the geometric mean of the two coefficients, with their common sign. Checked on every dataset of the page in floating point (within 1 ulp) and in exact arithmetic with integers of any length.',
    'r² = SSR/SST is the share of variance explained; the t test of β = 0 is the t test of ρ = 0: b/SE(b) = r √(n - 2)/√(1 - r²). Fisher: the exact law of r, and z = atanh(r) ≈ N(atanh ρ, 1/(n - 3)) for intervals.',
    'Regression towards the mean: in standard units the prediction is r z_x, closer to the mean; Galton\'s slope 0.646 (and 0.326 backwards). In security: the noisiest hosts of today are quieter tomorrow with no remedy at all.',
    'Security: correlated features are near duplicates (rerror_rate and srv_rerror_rate, r = 0.976); CPA recovers an AES key byte by byte as the guess whose Hamming-weight model correlates best with the power traces, equivalently whose regression line leaves the smallest residuals.',
  ],
  sections: [
    { id: 'th-theory', level: 0, title: '1. Theory' },
    {
      id: 'th-covariance',
      level: 1,
      title: '1.1 Covariance and correlation',
      blocks: [
        'For two random variables the covariance measures how their deviations from the means move together; the correlation divides it by the two standard deviations, which removes the units:',
        { formula: 'Cov(X, Y) = E[(X - μ_X)(Y - μ_Y)] = E[XY] - μ_X μ_Y\nρ(X, Y) = Cov(X, Y) / (σ_X σ_Y)\nsample:  r = Sxy / √(Sxx Syy),   Sxy = Σ (x_i - x̄)(y_i - ȳ),  Sxx = Σ (x_i - x̄)²,  Syy = Σ (y_i - ȳ)²' },
        'Properties. Covariance is bilinear and symmetric, Cov(aX + b, cY + d) = ac Cov(X, Y), and Var(X + Y) = Var(X) + Var(Y) + 2 Cov(X, Y). Correlation is unchanged by shifts and by positive scalings of either variable, and changes sign with a negative one. In the sample the factor 1/(n - 1) of the covariance and of the two variances cancels, so r does not depend on it.',
        'Every point contributes the product of its deviations: positive in the two quadrants where X and Y are on the same side of their means, negative in the other two. The sign of r says which quadrants prevail, its size how much.',
      ],
    },
    {
      id: 'th-geometry',
      level: 1,
      title: '1.2 The geometry: r is a cosine',
      blocks: [
        'Put the deviations into two vectors of R^n, x̃ = x - x̄ 1 and ỹ = y - ȳ 1. Then Sxy = x̃ · ỹ, Sxx = |x̃|², Syy = |ỹ|², and',
        { formula: 'r = x̃ · ỹ / (|x̃| |ỹ|) = cos θ\nCauchy-Schwarz: |x̃ · ỹ| ≤ |x̃| |ỹ|, with equality iff ỹ = b x̃   =>   |r| ≤ 1, and |r| = 1 iff the points lie on a line' },
        'So r = 0 means orthogonal deviation vectors, and r² will be the squared cosine, the share of |ỹ|² that projects onto x̃: the explained variance. Without centring the same cosine is the cosine similarity used on feature vectors, which also depends on the distance from the origin and is not a correlation.',
        'On the initial dataset of the page |x̃| = 206.07, |ỹ| = 223.41 and x̃ · ỹ = 25,155: cos θ = 0.546, θ = 56.9°.',
      ],
    },
    {
      id: 'th-dependence',
      level: 1,
      title: '1.3 Correlation, dependence and causation',
      blocks: [
        'Independence implies zero covariance when the moments exist, because E[XY] = E[X] E[Y]. The converse fails: with X symmetric around 0 and Y = X², Cov(X, Y) = E[X³] = 0 although Y is a function of X. Zero correlation means no linear association. For a bivariate normal, and only in special families like it, zero correlation does imply independence.',
        { list: [
          'Shape: Anscombe\'s quartet (1973) has four sets with the same means, variances, r = 0.816 and line y = 3.00 + 0.500 x, and four different pictures: a noisy line, a curve, a line with one outlier, a vertical column with one far point.',
          'Outliers: every point enters through the product of its deviations, so one far point can create a correlation (Anscombe IV) or hide an almost perfect one (Anscombe III).',
          'Heavy tails: on the raw bytes of NSL-KDD r = 0.054, in logarithms 0.546, Spearman on the raw values 0.605.',
          'Mixtures: log bytes have r = 0.546 on all connections but 0.305 among normal ones, 0.475 among DoS, 0.196 among Probe and negative among R2L and U2R: groups in different places of the plane make a correlation that no group has (Simpson\'s mechanism).',
          'Causation: r does not say who influences whom, nor whether a third variable drives both (the service drives both byte counts of a connection).',
        ] },
      ],
    },
    {
      id: 'th-sampling',
      level: 1,
      title: '1.4 The law of r in the sample',
      blocks: [
        'r is a statistic with a sampling distribution. For n points from a bivariate normal with correlation ρ the exact density was found by Fisher (1915); in the form of Hotelling (1953):',
        { formula: 'f(r) = (n - 2) Γ(n - 1) (1 - ρ²)^((n-1)/2) (1 - r²)^((n-4)/2) / (√(2π) Γ(n - 1/2) (1 - ρ r)^(n - 3/2)) · 2F1(1/2, 1/2; n - 1/2; (1 + ρ r)/2)\nρ = 0:   f(r) = (1 - r²)^((n-4)/2) / B(1/2, (n - 2)/2),   T = r √(n - 2)/√(1 - r²) ~ t(n - 2)\nFisher (1921):  z = atanh(r) ≈ N(atanh ρ, 1/(n - 3)),   95% interval: tanh(z ± 1.96/√(n - 3))' },
        'The law is skewed when ρ ≠ 0 (r cannot pass 1), the mean of r is slightly closer to 0 than ρ (n = 20, ρ = 0.6: 0.5896, computed by integrating the exact density), and z is nearly normal with a variance that does not depend on ρ: it stabilizes the variance, which is why intervals and comparisons of correlations use it. On the page, 2,000 samples of 20 points with ρ = 0.6 give mean r 0.5925, Fisher intervals covering ρ in 94.0% of the cases and the t test rejecting ρ = 0 in 84.0% (its power); with ρ = 0 and n = 10 it rejects in 4.8%, near the nominal 5%.',
        'For the initial dataset: t = 97.95 on 22,542 degrees of freedom, p ≈ 1.62 × 10^-1738 (computed in logarithms: the number itself underflows below 10^-308), interval [0.537, 0.555].',
      ],
    },
    {
      id: 'th-ranks',
      level: 1,
      title: '1.5 Rank correlations',
      blocks: [
        'Spearman (1904): Pearson\'s r computed on the ranks, ties sharing their mean rank; it measures monotonic association and ignores the size of extreme values. Kendall (1938): τ_b = (C - D)/√((n0 - n1)(n0 - n2)), with C and D the concordant and discordant pairs and n1, n2 the pairs tied in X and in Y.',
        'Counting pairs directly costs n² steps (254,104,696 pairs for 22,544 connections); Knight\'s algorithm (1966) sorts by X and counts the discordant pairs as inversions of Y with a merge sort, in n log n. The tests use the t law for Spearman and the normal approximation with the tie-corrected variance for Kendall, as SciPy does.',
        'Where Pearson and the ranks disagree the link is not linear: Anscombe III (0.816 against 0.991), the bytes (0.054 against 0.605), same_srv_rate and diff_srv_rate (-0.488 against -0.963).',
      ],
    },
    {
      id: 'th-least-squares',
      level: 1,
      title: '1.6 The least squares problem and its two solutions',
      blocks: [
        'The regression problem: find (a, b) that minimize the functional F(a, b) = Σ (y_i - a - b x_i)². Two solutions.',
        { formula: 'derivatives:   ∂F/∂a = -2 Σ e_i = 0,   ∂F/∂b = -2 Σ x_i e_i = 0\nnormal equations:   n a + (Σx) b = Σy,   (Σx) a + (Σx²) b = Σxy\n=>   b̂ = Sxy/Sxx,   â = ȳ - b̂ x̄       H = 2 [[n, Σx], [Σx, Σx²]],  det H = 4 n Sxx > 0\ncompleting the squares:   F(a, b) = n (ȳ - a - b x̄)² + Sxx (b - b̂)² + Syy (1 - r²)' },
        'The Hessian is constant and positive definite when the x are not all equal, so F is strictly convex and the stationary point is the unique global minimum. Completing the squares shows the same without derivatives: two non-negative squares that vanish only at (â, b̂) plus a constant, which is the minimum, F_min = Syy (1 - r²).',
        'Why squares: symmetric in the sign of the error, differentiable, closed form; maximum likelihood under normal errors with equal variance; and by the Gauss-Markov theorem the least squares estimators have the smallest variance among linear unbiased ones even without normality. The cost is sensitivity to outliers.',
        'The level curves of F are ellipses around (â, b̂). With x̄ far from 0 they are narrow and tilted, a sign of an ill-conditioned system: for Galton the matrix of the normal equations has condition number 6.8 million, with x centred 3.19. Centring (using the height at the centre a + b x̄ as parameter) decouples the two terms; numerical software does it, or uses a QR decomposition.',
      ],
    },
    {
      id: 'th-lines',
      level: 1,
      title: '1.7 The two regression lines and r as their geometric mean',
      blocks: [
        { formula: 'Y on X:  y - ȳ = byx (x - x̄),  byx = Sxy/Sxx = r s_Y/s_X\nX on Y:  x - x̄ = bxy (y - ȳ),  bxy = Sxy/Syy = r s_X/s_Y   (slope 1/bxy on the plane)\nbyx · bxy = Sxy²/(Sxx Syy) = r²   =>   r = sign(Sxy) √(byx · bxy)\nangle between the lines:  tan θ = (1 - r²)/|r| · s_X s_Y/(s_X² + s_Y²)' },
        'Regressing Y on X minimizes vertical gaps, X on Y horizontal ones: two different problems, two lines. Both pass through the centre and have the sign of r. On the plane the first has slope r s_Y/s_X, flatter than the standard deviation line s_Y/s_X; the second s_Y/(r s_X), steeper. They coincide only for |r| = 1. For r = 0 the first is horizontal (y = ȳ) and the second vertical (x = x̄): the "uncorrelated" picture of the blackboard.',
        'The identity of the assignment: |r| is the geometric mean of the two coefficients, and the sign is their common sign (they cannot have opposite signs, since both have the sign of Sxy). Consequences: byx · bxy ≤ 1; byx = bxy = r for standardized data.',
        'Checking it on a computer: in floating point r and √(byx · bxy) go through different roundings, so they agree within a few units in the last place (the page finds 0 or 1 ulp on every dataset). Exactly: every value is a finite decimal fraction, so with integer sums Dxx = n Σ X² - (Σ X)², Dyy and Dxy, the slopes are the fractions Dxy/Dxx and Dxy/Dyy (times powers of ten for the scales), their product reduced to lowest terms is compared digit by digit with Dxy²/(Dxx Dyy) reduced on its own, and r follows with 30 exact decimals from an integer square root. On the initial dataset r² is a fraction with more than 80 digits above and below the line.',
        'Galton: byx = 0.646, bxy = 0.326, r = 0.459 = √(0.646 · 0.326), angle between the lines 39.1°.',
      ],
    },
    {
      id: 'th-variance',
      level: 1,
      title: '1.8 The decomposition of the variance and the residuals',
      blocks: [
        { formula: 'y_i - ȳ = (ŷ_i - ȳ) + (y_i - ŷ_i)\nSST = Syy = SSR + SSE,   SSR = byx² Sxx = r² Syy,   SSE = Syy (1 - r²)\nR² = SSR/SST = r²' },
        'The cross term vanishes because the residuals are orthogonal to the constant and to x (the normal equations). r² is the share of the variance of Y explained by the line; the typical prediction error shrinks only by √(1 - r²), 0.87 for r = 0.5. On the initial dataset r² = 0.299.',
        'The plot of the residuals against x should be a shapeless band around 0: a curve means a non-linear relationship (Anscombe II), a fan a variance that changes with x, isolated points outliers.',
      ],
    },
    {
      id: 'th-inference',
      level: 1,
      title: '1.9 Inference on the line',
      blocks: [
        { formula: 'model:  y_i = α + β x_i + ε_i,  ε_i independent N(0, σ²)\nb ~ N(β, σ²/Sxx),   s² = SSE/(n - 2),   SE(b) = s/√Sxx,   SE(a) = s √(1/n + x̄²/Sxx)\nt = b/SE(b) ~ t(n - 2) under β = 0,   b/SE(b) = r √(n - 2)/√(1 - r²)' },
        'The test of β = 0 and the test of ρ = 0 are the same test, the same statistic written in two ways: asking whether the line is flat is asking whether the variables are correlated. The confidence interval for the slope is b ± t(0.975; n - 2) SE(b). For Galton: b = 0.646 ± 0.041, p = 1.73 × 10^-49.',
      ],
    },
    {
      id: 'th-mean',
      level: 1,
      title: '1.10 Regression towards the mean',
      blocks: [
        'Galton (1886): children of tall parents are tall, but less than their parents; the slope of the children on the mid-parent is 0.646. In standard units the prediction is ẑ_y = r z_x, closer to the mean whenever |r| < 1. It holds in both directions (the parents on the children: slope 0.326), so it is a property of imperfect correlation, not a mechanism that makes everybody average: the spread of the heights stays the same.',
        'In security it is a trap for evaluating countermeasures: select the hosts with the most alarms today, and tomorrow their alarms drop by themselves. On the page, 1,000 simulated hosts with correlation 0.5 between days: the top 5% stands at 2.10 standard deviations on day 1 and at 1.05 on day 2, as the regression line predicts. Only a comparison group separates the effect of a remedy from the regression.',
      ],
    },
    {
      id: 'th-numerics',
      level: 1,
      title: '1.11 Computing it without losing digits',
      blocks: [
        'The one-pass formula Sxy = Σ xy - Σx Σy/n subtracts two huge, nearly equal numbers when the data are far from 0: catastrophic cancellation. With Unix times in milliseconds added to Anscombe\'s x the plain sums give Sxx = -4,294,967,296, a negative sum of squares.',
        { list: [
          'Welford (1962): one pass with running means and co-moments, C_k = C_(k-1) + dx (y_k - ȳ_k); stable, fit for streams (logs, traces). It keeps 6 correct digits in the worst case of the page.',
          'Two passes with compensated (Neumaier) sums and the correction term of Chan, Golub and LeVeque (1983): the method of the page, within 1 ulp of the exact value in every case.',
          'Exact arithmetic: integers of any length, as in the check of the identity.',
          'The transcendental functions are not exact: ECMAScript leaves Math.log10, Math.log, Math.cos and the like implementation-approximated, so two engines can differ in the last bit. Node and Chromium do on some log10(1 + v) of the bytes, and the exact r of the bytes in logarithms changes from the 18th digit; +, -, ×, ÷ and the square root are correctly rounded by IEEE 754 and give the same result everywhere.',
        ] },
        'Libraries lose digits too: on the raw bytes of NSL-KDD, values up to 62,825,648, SciPy 1.17.1\'s pearsonr is 881 units in the last place from the exact r, the page 1.',
      ],
    },
    {
      id: 'th-security',
      level: 1,
      title: '1.12 Correlation in security: redundant features and power analysis',
      blocks: [
        'Feature redundancy: in NSL-KDD rerror_rate and srv_rerror_rate (r = 0.976), serror_rate and srv_serror_rate (0.966) are near duplicates: the shares of connections with errors to the same host and to the same service, which rise together in floods and scans. Correlation-based feature selection (Hall, 1999) keeps features correlated with the class and little with each other; correlated predictors make regression coefficients unstable (multicollinearity, the condition number again).',
        'Correlation power analysis (Brier, Clavier and Olivier, 2004): the consumption of a chip leaks the Hamming weight of the values it computes. For each guess k of a key byte, h_i(k) = HW(S(p_i ⊕ k)); the guess with the largest correlation with the traces is the key. Divide and conquer: 16 × 256 hypotheses instead of 2^128.',
        { formula: 'ρ(k*) = √(Var HW / (Var HW + σ²)) = √(2/(2 + σ²))      (Var HW = 2 for a uniform byte)\nρ(k* ⊕ d) = ρ(k*) κ(d),   κ(d) = corr(h(v ⊕ d), h(v))   (exact over the 256 values)\nN ≈ 3 + 2 z²_(1-α)/(atanh ρ - atanh ρ_w)²       (from Fisher\'s z: the difference of two z has variance 2/(N - 3))' },
        'Ghost peaks: wrong keys correlate with the right one through κ(d). Before the S-box κ(d) = 1 - HW(d)/4: 3/4 for one wrong bit, -1 for the complement, which ties with the right key in |r|. After the S-box the strongest ghost has κ = 3/16 (d = 0x3e). With σ = 4, ρ = 1/3: about 346 traces against the strongest ghost, 234 against a zero correlation; on the page the right byte ranks first with 1,000 traces (r = 0.352) and all 16 bytes are found already with 300.',
        'The regression view: the best guess is also the one whose regression line of the leakage on the model leaves the smallest residual sum of squares, Syy (1 - r²); the slope estimates the gain (1.005 for a true 1). Linear regression attacks (Schindler, Lemke and Paar, 2005) estimate the weight of each bit; most univariate attacks are CPA with different models (Doget, Prouff, Rivain and Standaert, 2011).',
        'Defences lower ρ: noise divides it by √(1 + σ²/2) and multiplies the traces roughly by σ²; shuffling the 16 bytes divides it by 16; masking splits each value into random shares and makes the first-order correlation zero, forcing higher-order attacks: zero correlation is not independence.',
      ],
    },
    {
      id: 'th-outline',
      level: 0,
      title: '2. Presentation outline (about 5 minutes)',
      blocks: [
        {
          outline: [
            { time: '0:00', title: 'The assignment', text: 'Four points: explore correlation, its relationship with regression, solve the least squares problem in a and b, and on any dataset compute the two regression lines and verify that r is the geometric mean of the regression coefficients.' },
            { time: '0:30', title: 'Correlation', text: 'From covariance to r = Sxy/√(Sxx Syy); r is the cosine between the centred vectors, so |r| ≤ 1 by Cauchy-Schwarz. Limits: Anscombe (same r 0.816, four shapes), Y = X², heavy tails (bytes: 0.054 raw, 0.546 in logs, Spearman 0.605), mixtures, causation.' },
            { time: '1:20', title: 'In the sample', text: 'Fisher\'s exact law of r and the z transform; the t test; the simulation: coverage 94.0%, power 84.0%, size 4.8%. Ranks: Spearman and Kendall with Knight\'s n log n algorithm.' },
            { time: '2:00', title: 'Least squares', text: 'F(a, b) = Σ (y - a - bx)²: normal equations and positive definite Hessian; or completing the squares, F = n (ȳ - a - b x̄)² + Sxx (b - b̂)² + Syy (1 - r²): unique minimum Syy (1 - r²). Ellipses and conditioning: 6.8 million for Galton, 3.19 centred.' },
            { time: '2:50', title: 'Two lines, one identity', text: 'Y on X and X on Y, both through the centre, coinciding for |r| = 1, horizontal and vertical for r = 0. byx · bxy = r², so r = sign · √(byx · bxy): checked on every dataset within 1 ulp and exactly with BigInt. Galton: 0.646 · 0.326 = 0.459².' },
            { time: '3:40', title: 'r², inference, regression to the mean', text: 'SST = SSR + SSE, R² = r²; the slope test is the r test. Galton\'s regression towards the mean, and its security trap: 2.10 to 1.05 standard deviations with no intervention.' },
            { time: '4:20', title: 'Security and conclusion', text: 'NSL-KDD: near-duplicate features (0.976). CPA on AES: the key is the guess with the highest correlation, the best regression line; ghosts, Fisher\'s trace count (346), defences. Checks: 77 of 77 against SciPy, mpmath, Python fractions and a Python port.' },
          ],
        },
        { note: 'Numbers to remember: initial dataset r = 0.546, byx = 0.592, bxy = 0.504, √(0.592 · 0.504) = 0.546; Anscombe r = 0.816, y = 3.00 + 0.500 x; Galton r = 0.459, slopes 0.646 and 0.326, angle 39.1°, p = 1.73 × 10^-49; bytes r 0.054, logs 0.546, Spearman 0.605, Kendall 0.503; SciPy 881 ulps off; plain sums Sxx = -4,294,967,296 with Unix milliseconds; simulation coverage 94.0%, power 84.0%, size 4.8%; regression to the mean 2.10 to 1.05; CPA ρ = 1/3, ghost κ = 3/16, 346 traces, 16 of 16 bytes with 300.' },
      ],
    },
    {
      id: 'th-questions',
      level: 0,
      title: '3. Likely questions',
      blocks: [
        {
          qa: [
            { q: 'What is the correlation coefficient, and why not just use the covariance?', a: 'r = Cov(X, Y)/(s_X s_Y) = Sxy/√(Sxx Syy). The covariance has the units of X times Y and its size depends on the scale; dividing by the standard deviations gives a pure number in [-1, 1], invariant to shifts and positive scalings, that can be compared across datasets.' },
            { q: 'Why is |r| ≤ 1, and when is it equal to 1?', a: 'r is the cosine of the angle between the centred vectors x - x̄ and y - ȳ, so |r| ≤ 1 is the Cauchy-Schwarz inequality. Equality holds iff the vectors are parallel, y - ȳ = b (x - x̄): all points on one line, increasing for r = 1, decreasing for r = -1.' },
            { q: 'Does zero correlation mean independence?', a: 'No. Independence implies zero correlation (when the moments exist), not the converse: Y = X² with X symmetric has Cov = E[X³] = 0 but Y is a function of X. Zero correlation means no linear association. For a bivariate normal, zero correlation does imply independence.' },
            { q: 'Solve the least squares problem.', a: 'Minimize F(a, b) = Σ (y_i - a - b x_i)². Setting the partial derivatives to zero gives the normal equations; the first says the line passes through (x̄, ȳ), and then b̂ = Sxy/Sxx, â = ȳ - b̂ x̄. The Hessian 2 [[n, Σx], [Σx, Σx²]] has determinant 4 n Sxx > 0 and positive trace, so F is strictly convex and this is the unique minimum.' },
            { q: 'Can you show it is a minimum without derivatives?', a: 'Yes, by completing the squares: F(a, b) = n (ȳ - a - b x̄)² + Sxx (b - b̂)² + Syy (1 - r²). The first two terms are non-negative and vanish only at b = b̂, a = ȳ - b̂ x̄; the third does not depend on (a, b) and is the minimum value, the residual sum of squares Syy (1 - r²).' },
            { q: 'Why are there two regression lines?', a: 'Because predicting Y from X and X from Y are different problems: the first minimizes vertical squared gaps, the second horizontal ones. Y on X has slope r s_Y/s_X, X on Y has slope s_Y/(r s_X) on the plane. Both pass through the centre; they coincide only when |r| = 1.' },
            { q: 'Prove that r is the geometric mean of the regression coefficients.', a: 'byx = Sxy/Sxx and bxy = Sxy/Syy, so byx · bxy = Sxy²/(Sxx Syy) = r². Both slopes and r have the sign of Sxy, hence r = sign(Sxy) √(byx · bxy). On the page this is checked on ten datasets in floating point (0 or 1 ulp apart) and exactly, with integer arithmetic: the two fractions are the same digit by digit.' },
            { q: 'What happens to the two lines when r = 0? And when r = ±1?', a: 'For r = 0 the line of Y on X is horizontal, y = ȳ (X does not help predict Y), and the line of X on Y is vertical, x = x̄: they are perpendicular, the case drawn on the blackboard. For |r| = 1 they coincide. In between the angle satisfies tan θ = (1 - r²)/|r| · s_X s_Y/(s_X² + s_Y²).' },
            { q: 'Can the two regression coefficients have opposite signs? Can both be greater than 1?', a: 'No to the first: both have the sign of Sxy. As for the second, their product is r² ≤ 1, so they cannot both exceed 1 in absolute value: if one is large the other is small.' },
            { q: 'What does r² mean?', a: 'The share of the variance of Y explained by the regression line: SST = SSR + SSE with SSR = r² SST. On the initial dataset r = 0.546 explains only 29.9% of the variance. The residual standard deviation shrinks by √(1 - r²).' },
            { q: 'How do you test whether the correlation is significant?', a: 'Under ρ = 0 and normality, t = r √(n - 2)/√(1 - r²) has a t law with n - 2 degrees of freedom. It is exactly the t statistic of the slope, b/SE(b): testing β = 0 and ρ = 0 is the same test. For an interval on ρ, Fisher\'s z = atanh(r) is nearly normal with variance 1/(n - 3).' },
            { q: 'Why does Fisher\'s z transformation help?', a: 'The law of r is skewed and its variance depends on ρ, (1 - ρ²)²/n approximately. z = atanh(r) is nearly normal with variance 1/(n - 3) whatever ρ: it stabilizes the variance, so intervals and comparisons of correlations become simple. It is also what estimates the number of traces of a side-channel attack.' },
            { q: 'When would you use Spearman or Kendall instead of Pearson?', a: 'When the link is monotonic but not linear, with outliers or heavy tails, or with ordinal data. Spearman is Pearson on the ranks; Kendall counts concordant minus discordant pairs. On the raw bytes of NSL-KDD Pearson gives 0.054, Spearman 0.605, Kendall 0.503.' },
            { q: 'What is regression towards the mean?', a: 'In standard units the regression prediction is r z_x: with |r| < 1 it is always closer to the mean. Galton found it in heights (slope 0.646), and it holds in both directions (0.326 backwards). It is a statistical effect of imperfect correlation, not a cause: in security, hosts selected for many alarms look better the next day with no remedy.' },
            { q: 'What can go wrong numerically when computing r?', a: 'The one-pass textbook formula suffers catastrophic cancellation when the data are far from 0: with Unix milliseconds added to x it even gives a negative Sxx. Two passes with compensated sums, or Welford\'s updating algorithm, avoid it. On heavy-tailed data even SciPy loses about three digits (881 ulps); the page stays within 1 ulp.' },
            { q: 'How did you verify the identity exactly?', a: 'Every number of a dataset is a finite decimal, so it is a fraction m/10^k. With BigInt the sums n Σx² - (Σx)², n Σy² - (Σy)², n Σxy - Σx Σy are exact integers; the slopes become fractions in lowest terms, their product is compared with r² reduced separately, and r is written with 30 exact decimals via the integer square root. It also checks the floating point result: r is within 1 ulp of the exact value.' },
            { q: 'What does Anscombe\'s quartet teach?', a: 'That summary statistics are not enough: four datasets with the same means, variances, r = 0.816 and regression line look completely different. Always plot the data and the residuals.' },
            { q: 'How is correlation used in an intrusion detection dataset like NSL-KDD?', a: 'To find redundant features: pairs with |r| near 1, like rerror_rate and srv_rerror_rate (0.976), carry almost the same information. Correlation-based feature selection keeps features correlated with the class and not with each other; correlated predictors also make regression coefficients unstable.' },
            { q: 'How does correlation power analysis work?', a: 'The power consumption leaks the Hamming weight of intermediate values. For each of the 256 guesses of a key byte, predict HW(S(p ⊕ k)) for every trace and correlate the predictions with the measured consumption: the right guess has the largest correlation, ρ = √(2/(2 + σ²)). Repeating for the 16 bytes recovers the AES-128 key with 16 × 256 hypotheses.' },
            { q: 'Why does CPA target the S-box output and not the XOR with the key?', a: 'Because the models of wrong keys correlate with the right one. Before the S-box κ(d) = 1 - HW(d)/4: a key wrong in one bit keeps 3/4 of the correlation and the complement has the same |r|. The S-box is non-linear, so after it the strongest ghost has only κ = 3/16 and the right key stands out with far fewer traces.' },
            { q: 'How many traces does an attack need?', a: 'With Fisher\'s z: the correlations of the right key and of the strongest competitor have z values with variance 1/(N - 3) each, so N ≈ 3 + 2 z²_(1-α)/(atanh ρ - atanh ρ_w)². With σ = 4 (ρ = 1/3) and the ghost at 0.0625 that is about 346 traces at α = 10^-4; with a zero competitor 234, the form of Mangard\'s rule.' },
            { q: 'Where is regression in CPA?', a: 'Choosing the guess with the largest r is choosing the one whose regression line of the leakage on the model leaves the smallest residual sum of squares, Syy (1 - r²). The slope of that line estimates the gain of the device (1.005 for a true 1). Linear regression attacks generalize this to one coefficient per bit.' },
            { q: 'How do countermeasures relate to correlation?', a: 'They lower ρ. Noise divides it by √(1 + σ²/2), so the traces grow roughly with σ²; shuffling the order of the bytes divides it by 16; masking makes the first-order correlation zero, but not the dependence, which second-order attacks exploit by combining two samples.' },
            { q: 'How did you check the numbers?', a: '77 checks on the page: the data against the original files; r, slopes and exact digits against Python fractions; tests, intervals and rank correlations against SciPy 1.17.1; the density of r against mpmath; the S-box against FIPS-197; simulations and traces against an independent Python port of the same generator, where the attack correlates directly over the traces.' },
          ],
        },
      ],
    },
  ],
};

const it = {
  intro: [
    `Questa pagina raccoglie la teoria dietro all'Homework #8, per studiarla e saperla spiegare alla cattedra: covarianza e correlazione, la geometria di r, che cosa la correlazione dice e che cosa no, la sua legge nel campione, le correlazioni di rango, il problema dei minimi quadrati e le sue due soluzioni, le due rette di regressione e l'identità che fa di r la media geometrica dei coefficienti di regressione, la scomposizione della varianza, l'inferenza sulla retta, la regressione verso la media, come calcolare tutto questo senza perdere cifre, e come la correlazione si usa nella sicurezza, dalle variabili ridondanti alla correlation power analysis. Qualcosa ripete apposta la pagina dell'homework.`,
    `La sezione 1 è la teoria, la 2 una scaletta per presentare l'homework in circa cinque minuti, la 3 le domande che il professore farà probabilmente, con risposte brevi da dire a voce. Le risposte restano chiuse: provate a rispondere, poi apritele. Anche le sezioni partono chiuse: il riassunto qui sotto dà l'essenziale, e un clic su un titolo, o l'indice, apre una sezione. I numeri citati sono quelli della pagina dell'homework con i valori iniziali: log10(1 + src_bytes) e log10(1 + dst_bytes) sulle 22.544 connessioni del test set di NSL-KDD, le 928 famiglie di Galton, il quartetto di Anscombe, seme 2026, e per l'attacco sigma = 4 con 1.000 tracce.`,
  ],
  summary: [
    'r = Sxy/√(Sxx Syy) = Cov(X, Y)/(s_X s_Y): un numero puro in [-1, 1], che non cambia con traslazioni e scale positive. È il coseno dell\'angolo fra i vettori centrati, quindi |r| ≤ 1 è Cauchy-Schwarz e |r| = 1 vuol dire punti su una retta.',
    'r misura solo il legame lineare: Y = X² con X simmetrica ha r = 0; i quattro insiemi di Anscombe hanno tutti r = 0,816; sui byte grezzi di NSL-KDD r = 0,054 mentre Spearman vale 0,605. L\'indipendenza implica r = 0, non il contrario; correlazione non è causalità.',
    'Minimi quadrati: F(a, b) = Σ (y_i - a - b x_i)² = n (ȳ - a - b x̄)² + Sxx (b - b̂)² + Syy (1 - r²). Il minimo è unico, b̂ = Sxy/Sxx, â = ȳ - b̂ x̄, e F_min = Syy (1 - r²). Le equazioni normali e l\'hessiana definita positiva (determinante 4 n Sxx) danno la stessa risposta.',
    'Due rette: Y su X con pendenza byx = Sxy/Sxx = r s_Y/s_X, X su Y con bxy = Sxy/Syy = r s_X/s_Y. Passano entrambe per (x̄, ȳ); coincidono per |r| = 1 e sono orizzontale e verticale per r = 0.',
    'byx · bxy = Sxy²/(Sxx Syy) = r², quindi r = segno(Sxy) √(byx · bxy): r è la media geometrica dei due coefficienti, con il loro segno comune. Verificato su ogni dataset della pagina in virgola mobile (entro 1 ulp) e in aritmetica esatta con interi di lunghezza arbitraria.',
    'r² = SSR/SST è la quota di varianza spiegata; il test t di β = 0 è il test t di ρ = 0: b/SE(b) = r √(n - 2)/√(1 - r²). Fisher: la legge esatta di r, e z = atanh(r) ≈ N(atanh ρ, 1/(n - 3)) per gli intervalli.',
    'Regressione verso la media: in unità standard la previsione è r z_x, più vicina alla media; la pendenza di Galton è 0,646 (e 0,326 all\'indietro). Nella sicurezza: gli host più rumorosi di oggi domani lo sono meno, senza alcun rimedio.',
    'Sicurezza: variabili correlate sono quasi doppioni (rerror_rate e srv_rerror_rate, r = 0,976); la CPA ricava una chiave AES byte per byte come l\'ipotesi il cui modello a peso di Hamming correla meglio con le tracce di consumo, cioè quella la cui retta di regressione lascia i residui più piccoli.',
  ],
  sections: [
    { id: 'th-theory', level: 0, title: '1. Teoria' },
    {
      id: 'th-covariance',
      level: 1,
      title: '1.1 Covarianza e correlazione',
      blocks: [
        'Per due variabili aleatorie la covarianza misura quanto le loro deviazioni dalla media si muovono insieme; la correlazione la divide per le due deviazioni standard, e così toglie le unità di misura:',
        { formula: 'Cov(X, Y) = E[(X - μ_X)(Y - μ_Y)] = E[XY] - μ_X μ_Y\nρ(X, Y) = Cov(X, Y) / (σ_X σ_Y)\ncampione:  r = Sxy / √(Sxx Syy),   Sxy = Σ (x_i - x̄)(y_i - ȳ),  Sxx = Σ (x_i - x̄)²,  Syy = Σ (y_i - ȳ)²' },
        'Proprietà. La covarianza è bilineare e simmetrica, Cov(aX + b, cY + d) = ac Cov(X, Y), e Var(X + Y) = Var(X) + Var(Y) + 2 Cov(X, Y). La correlazione non cambia se una delle due variabili viene traslata o moltiplicata per una costante positiva, e cambia segno con una negativa. Nel campione il fattore 1/(n - 1) della covarianza e delle due varianze si semplifica, quindi r non dipende da lui.',
        'Ogni punto contribuisce con il prodotto delle sue deviazioni: positivo nei due quadranti in cui X e Y stanno dalla stessa parte della loro media, negativo negli altri due. Il segno di r dice quali quadranti prevalgono, la sua grandezza quanto.',
      ],
    },
    {
      id: 'th-geometry',
      level: 1,
      title: '1.2 La geometria: r è un coseno',
      blocks: [
        'Mettiamo le deviazioni in due vettori di R^n, x̃ = x - x̄ 1 e ỹ = y - ȳ 1. Allora Sxy = x̃ · ỹ, Sxx = |x̃|², Syy = |ỹ|², e',
        { formula: 'r = x̃ · ỹ / (|x̃| |ỹ|) = cos θ\nCauchy-Schwarz: |x̃ · ỹ| ≤ |x̃| |ỹ|, con l\'uguaglianza se e solo se ỹ = b x̃   =>   |r| ≤ 1, e |r| = 1 se e solo se i punti stanno su una retta' },
        'Quindi r = 0 vuol dire vettori delle deviazioni ortogonali, e r² sarà il coseno al quadrato, la quota di |ỹ|² che si proietta su x̃: la varianza spiegata. Senza centrare, lo stesso coseno è la cosine similarity usata sui vettori di caratteristiche, che dipende anche dalla distanza dall\'origine e non è una correlazione.',
        'Nel dataset iniziale della pagina |x̃| = 206,07, |ỹ| = 223,41 e x̃ · ỹ = 25.155: cos θ = 0,546, θ = 56,9°.',
      ],
    },
    {
      id: 'th-dependence',
      level: 1,
      title: '1.3 Correlazione, dipendenza e causalità',
      blocks: [
        'L\'indipendenza implica covarianza nulla quando i momenti esistono, perché E[XY] = E[X] E[Y]. Il contrario no: con X simmetrica attorno a 0 e Y = X², Cov(X, Y) = E[X³] = 0 anche se Y è una funzione di X. Correlazione nulla vuol dire assenza di legame lineare. Per una normale bivariata, e solo in famiglie speciali come quella, correlazione nulla implica indipendenza.',
        { list: [
          'La forma: il quartetto di Anscombe (1973) ha quattro insiemi con le stesse medie, varianze, r = 0,816 e retta y = 3,00 + 0,500 x, e quattro disegni diversi: una retta con rumore, una curva, una retta con un punto anomalo, una colonna verticale con un solo punto lontano.',
          'I punti anomali: ogni punto entra con il prodotto delle sue deviazioni, quindi un solo punto lontano può creare una correlazione (Anscombe IV) o nasconderne una quasi perfetta (Anscombe III).',
          'Le code pesanti: sui byte grezzi di NSL-KDD r = 0,054, in logaritmo 0,546, Spearman sui valori grezzi 0,605.',
          'I miscugli: i byte in logaritmo hanno r = 0,546 su tutte le connessioni ma 0,305 fra le normali, 0,475 fra i DoS, 0,196 fra i Probe e negativa fra R2L e U2R: gruppi in posti diversi del piano creano una correlazione che nessun gruppo ha (il meccanismo di Simpson).',
          'La causalità: r non dice chi influenza chi, né se una terza variabile guida entrambe (il servizio guida i due conteggi di byte di una connessione).',
        ] },
      ],
    },
    {
      id: 'th-sampling',
      level: 1,
      title: '1.4 La legge di r nel campione',
      blocks: [
        'r è una statistica con una sua legge campionaria. Per n punti da una normale bivariata con correlazione ρ la densità esatta l\'ha trovata Fisher (1915); nella forma di Hotelling (1953):',
        { formula: 'f(r) = (n - 2) Γ(n - 1) (1 - ρ²)^((n-1)/2) (1 - r²)^((n-4)/2) / (√(2π) Γ(n - 1/2) (1 - ρ r)^(n - 3/2)) · 2F1(1/2, 1/2; n - 1/2; (1 + ρ r)/2)\nρ = 0:   f(r) = (1 - r²)^((n-4)/2) / B(1/2, (n - 2)/2),   T = r √(n - 2)/√(1 - r²) ~ t(n - 2)\nFisher (1921):  z = atanh(r) ≈ N(atanh ρ, 1/(n - 3)),   intervallo al 95%: tanh(z ± 1,96/√(n - 3))' },
        'La legge è asimmetrica quando ρ ≠ 0 (r non può superare 1), la media di r è un po\' più vicina a 0 di ρ (n = 20, ρ = 0,6: 0,5896, integrando la densità esatta), e z è quasi normale con una varianza che non dipende da ρ: stabilizza la varianza, ed è per questo che intervalli e confronti fra correlazioni la usano. Sulla pagina 2.000 campioni di 20 punti con ρ = 0,6 danno r medio 0,5925, intervalli di Fisher che contengono ρ nel 94,0% dei casi e il test t che rifiuta ρ = 0 nell\'84,0% (la sua potenza); con ρ = 0 e n = 10 rifiuta nel 4,8%, vicino al 5% nominale.',
        'Per il dataset iniziale: t = 97,95 con 22.542 gradi di libertà, p ≈ 1,62 × 10^-1738 (calcolato in logaritmi: il numero va in underflow sotto 10^-308), intervallo [0,537; 0,555].',
      ],
    },
    {
      id: 'th-ranks',
      level: 1,
      title: '1.5 Le correlazioni di rango',
      blocks: [
        'Spearman (1904): r di Pearson calcolato sui ranghi, con i pari merito che prendono la media dei loro ranghi; misura il legame monotono e ignora la grandezza dei valori estremi. Kendall (1938): τ_b = (C - D)/√((n0 - n1)(n0 - n2)), con C e D le coppie concordi e discordi e n1, n2 le coppie pari in X e in Y.',
        'Contare le coppie direttamente costa n² passi (254.104.696 coppie per 22.544 connessioni); l\'algoritmo di Knight (1966) ordina per X e conta le coppie discordi come inversioni di Y con un merge sort, in n log n. I test usano la legge t per Spearman e l\'approssimazione normale con la varianza corretta per i pari merito per Kendall, come SciPy.',
        'Dove Pearson e i ranghi non sono d\'accordo il legame non è lineare: Anscombe III (0,816 contro 0,991), i byte (0,054 contro 0,605), same_srv_rate e diff_srv_rate (-0,488 contro -0,963).',
      ],
    },
    {
      id: 'th-least-squares',
      level: 1,
      title: '1.6 Il problema dei minimi quadrati e le sue due soluzioni',
      blocks: [
        'Il problema della regressione: trovare (a, b) che rendono minimo il funzionale F(a, b) = Σ (y_i - a - b x_i)². Due soluzioni.',
        { formula: 'derivate:   ∂F/∂a = -2 Σ e_i = 0,   ∂F/∂b = -2 Σ x_i e_i = 0\nequazioni normali:   n a + (Σx) b = Σy,   (Σx) a + (Σx²) b = Σxy\n=>   b̂ = Sxy/Sxx,   â = ȳ - b̂ x̄       H = 2 [[n, Σx], [Σx, Σx²]],  det H = 4 n Sxx > 0\ncompletando i quadrati:   F(a, b) = n (ȳ - a - b x̄)² + Sxx (b - b̂)² + Syy (1 - r²)' },
        'L\'hessiana è costante e definita positiva quando le x non sono tutte uguali, quindi F è strettamente convessa e il punto stazionario è l\'unico minimo globale. Completare i quadrati mostra lo stesso senza derivate: due quadrati non negativi che si annullano solo in (â, b̂) più una costante, che è il minimo, F_min = Syy (1 - r²).',
        'Perché i quadrati: simmetrici nel segno dell\'errore, derivabili, soluzione in forma chiusa; massima verosimiglianza con errori normali di uguale varianza; e per il teorema di Gauss-Markov gli stimatori dei minimi quadrati hanno la varianza più piccola fra quelli lineari non distorti anche senza normalità. Il prezzo è la sensibilità ai punti anomali.',
        'Le curve di livello di F sono ellissi attorno a (â, b̂). Con x̄ lontano da 0 sono strette e inclinate, segno di un sistema mal condizionato: per Galton la matrice delle equazioni normali ha numero di condizione 6,8 milioni, con x centrato 3,19. Centrare (usare come parametro l\'altezza nel centro a + b x̄) separa i due termini; i programmi numerici lo fanno, o usano la decomposizione QR.',
      ],
    },
    {
      id: 'th-lines',
      level: 1,
      title: '1.7 Le due rette di regressione e r come loro media geometrica',
      blocks: [
        { formula: 'Y su X:  y - ȳ = byx (x - x̄),  byx = Sxy/Sxx = r s_Y/s_X\nX su Y:  x - x̄ = bxy (y - ȳ),  bxy = Sxy/Syy = r s_X/s_Y   (pendenza 1/bxy nel piano)\nbyx · bxy = Sxy²/(Sxx Syy) = r²   =>   r = segno(Sxy) √(byx · bxy)\nangolo fra le rette:  tan θ = (1 - r²)/|r| · s_X s_Y/(s_X² + s_Y²)' },
        'Regredire Y su X rende minimi gli scarti verticali, X su Y quelli orizzontali: due problemi diversi, due rette. Passano entrambe per il centro e hanno il segno di r. Nel piano la prima ha pendenza r s_Y/s_X, più piatta della retta delle deviazioni standard s_Y/s_X; la seconda s_Y/(r s_X), più ripida. Coincidono solo per |r| = 1. Per r = 0 la prima è orizzontale (y = ȳ) e la seconda verticale (x = x̄): il disegno "uncorrelated" della lavagna.',
        'L\'identità della consegna: |r| è la media geometrica dei due coefficienti, e il segno è il loro segno comune (non possono avere segni opposti, perché hanno entrambi il segno di Sxy). Conseguenze: byx · bxy ≤ 1; byx = bxy = r per dati standardizzati.',
        'Verificarla su un computer: in virgola mobile r e √(byx · bxy) passano per arrotondamenti diversi, quindi coincidono a meno di qualche unità dell\'ultima cifra (la pagina trova 0 o 1 ulp su ogni dataset). In modo esatto: ogni valore è una frazione decimale finita, quindi con le somme intere Dxx = n Σ X² - (Σ X)², Dyy e Dxy le pendenze sono le frazioni Dxy/Dxx e Dxy/Dyy (per potenze di dieci dovute alle scale), il loro prodotto ridotto ai minimi termini si confronta cifra per cifra con Dxy²/(Dxx Dyy) ridotto per conto suo, e r si ricava con 30 decimali esatti dalla radice quadrata intera. Nel dataset iniziale r² è una frazione con più di 80 cifre sopra e sotto la linea.',
        'Galton: byx = 0,646, bxy = 0,326, r = 0,459 = √(0,646 · 0,326), angolo fra le rette 39,1°.',
      ],
    },
    {
      id: 'th-variance',
      level: 1,
      title: '1.8 La scomposizione della varianza e i residui',
      blocks: [
        { formula: 'y_i - ȳ = (ŷ_i - ȳ) + (y_i - ŷ_i)\nSST = Syy = SSR + SSE,   SSR = byx² Sxx = r² Syy,   SSE = Syy (1 - r²)\nR² = SSR/SST = r²' },
        'Il doppio prodotto si annulla perché i residui sono ortogonali alla costante e alla x (le equazioni normali). r² è la quota della varianza di Y spiegata dalla retta; l\'errore tipico della previsione si riduce solo di √(1 - r²), 0,87 per r = 0,5. Nel dataset iniziale r² = 0,299.',
        'Il grafico dei residui contro x deve essere una fascia senza forma attorno a 0: una curva vuol dire una relazione non lineare (Anscombe II), un ventaglio una varianza che cambia con x, punti isolati valori anomali.',
      ],
    },
    {
      id: 'th-inference',
      level: 1,
      title: '1.9 Inferenza sulla retta',
      blocks: [
        { formula: 'modello:  y_i = α + β x_i + ε_i,  ε_i indipendenti N(0, σ²)\nb ~ N(β, σ²/Sxx),   s² = SSE/(n - 2),   SE(b) = s/√Sxx,   SE(a) = s √(1/n + x̄²/Sxx)\nt = b/SE(b) ~ t(n - 2) se β = 0,   b/SE(b) = r √(n - 2)/√(1 - r²)' },
        'Il test di β = 0 e il test di ρ = 0 sono lo stesso test, la stessa statistica scritta in due modi: chiedersi se la retta è piatta è chiedersi se le variabili sono correlate. L\'intervallo di confidenza per la pendenza è b ± t(0,975; n - 2) SE(b). Per Galton: b = 0,646 ± 0,041, p = 1,73 × 10^-49.',
      ],
    },
    {
      id: 'th-mean',
      level: 1,
      title: '1.10 La regressione verso la media',
      blocks: [
        'Galton (1886): i figli di genitori alti sono alti, ma meno dei genitori; la pendenza dei figli sul genitore medio è 0,646. In unità standard la previsione è ẑ_y = r z_x, più vicina alla media ogni volta che |r| < 1. Vale nei due sensi (i genitori sui figli: pendenza 0,326), quindi è una proprietà della correlazione imperfetta, non un meccanismo che rende tutti medi: la dispersione delle altezze resta la stessa.',
        'Nella sicurezza è una trappola quando si valutano le contromisure: si scelgono gli host con più allarmi oggi, e domani i loro allarmi calano da soli. Sulla pagina, 1.000 host simulati con correlazione 0,5 fra i giorni: il 5% più rumoroso sta a 2,10 deviazioni standard il primo giorno e a 1,05 il secondo, come prevede la retta di regressione. Solo un gruppo di confronto separa l\'effetto di un rimedio dalla regressione.',
      ],
    },
    {
      id: 'th-numerics',
      level: 1,
      title: '1.11 Calcolarla senza perdere cifre',
      blocks: [
        'La formula in una passata Sxy = Σ xy - Σx Σy/n sottrae due numeri enormi e quasi uguali quando i dati sono lontani dallo 0: cancellazione catastrofica. Aggiungendo alle x di Anscombe gli istanti Unix in millisecondi, le somme semplici danno Sxx = -4.294.967.296, una somma di quadrati negativa.',
        { list: [
          'Welford (1962): una passata con medie e co-momenti aggiornati, C_k = C_(k-1) + dx (y_k - ȳ_k); stabile, adatta ai flussi (log, tracce). Nel caso peggiore della pagina tiene 6 cifre giuste.',
          'Due passate con somme compensate (Neumaier) e il termine correttivo di Chan, Golub e LeVeque (1983): il metodo della pagina, entro 1 ulp dal valore esatto in ogni caso.',
          'Aritmetica esatta: interi di lunghezza arbitraria, come nella verifica dell\'identità.',
          'Le funzioni trascendenti non sono esatte: ECMAScript lascia Math.log10, Math.log, Math.cos e simili approssimate dalla singola implementazione, e due motori possono differire nell\'ultimo bit. Node e Chromium lo fanno su alcuni log10(1 + v) dei byte, e r esatto dei byte in logaritmo cambia dalla diciottesima cifra; +, -, ×, ÷ e la radice quadrata invece sono arrotondate correttamente da IEEE 754 e danno ovunque lo stesso risultato.',
        ] },
        'Anche le librerie perdono cifre: sui byte grezzi di NSL-KDD, valori fino a 62.825.648, pearsonr di SciPy 1.17.1 dista 881 unità dell\'ultima cifra dal valore esatto di r, la pagina 1.',
      ],
    },
    {
      id: 'th-security',
      level: 1,
      title: '1.12 La correlazione nella sicurezza: variabili ridondanti e analisi del consumo',
      blocks: [
        'Variabili ridondanti: in NSL-KDD rerror_rate e srv_rerror_rate (r = 0,976), serror_rate e srv_serror_rate (0,966) sono quasi doppioni: le quote di connessioni con errori verso lo stesso host e verso lo stesso servizio, che salgono insieme durante flood e scansioni. La selezione delle caratteristiche basata sulla correlazione (Hall, 1999) tiene variabili correlate con la classe e poco fra loro; predittori correlati rendono instabili i coefficienti di una regressione (multicollinearità, di nuovo il numero di condizione).',
        'La correlation power analysis (Brier, Clavier e Olivier, 2004): il consumo di un chip rivela il peso di Hamming dei valori che calcola. Per ogni ipotesi k su un byte di chiave, h_i(k) = HW(S(p_i ⊕ k)); l\'ipotesi con la correlazione più alta con le tracce è la chiave. Divide et impera: 16 × 256 ipotesi invece di 2^128.',
        { formula: 'ρ(k*) = √(Var HW / (Var HW + σ²)) = √(2/(2 + σ²))      (Var HW = 2 per un byte uniforme)\nρ(k* ⊕ d) = ρ(k*) κ(d),   κ(d) = corr(h(v ⊕ d), h(v))   (esatta sui 256 valori)\nN ≈ 3 + 2 z²_(1-α)/(atanh ρ - atanh ρ_w)²       (dalla z di Fisher: la differenza di due z ha varianza 2/(N - 3))' },
        'I picchi fantasma: le chiavi sbagliate sono correlate con quella giusta attraverso κ(d). Prima della S-box κ(d) = 1 - HW(d)/4: 3/4 per un bit sbagliato, -1 per il complemento, che pareggia con la chiave giusta in |r|. Dopo la S-box il fantasma più forte ha κ = 3/16 (d = 0x3e). Con σ = 4, ρ = 1/3: circa 346 tracce contro il fantasma più forte, 234 contro una correlazione nulla; sulla pagina il byte giusto è primo con 1.000 tracce (r = 0,352) e tutti i 16 byte si trovano già con 300.',
        'La lettura come regressione: l\'ipotesi migliore è anche quella la cui retta di regressione del consumo sul modello lascia la somma dei quadrati dei residui più piccola, Syy (1 - r²); la pendenza stima il guadagno (1,005 per un valore vero di 1). Gli attacchi di regressione lineare (Schindler, Lemke e Paar, 2005) stimano il peso di ogni bit; i più usati attacchi univariati sono CPA con modelli diversi (Doget, Prouff, Rivain e Standaert, 2011).',
        'Le difese abbassano ρ: il rumore lo divide per √(1 + σ²/2) e moltiplica le tracce circa per σ²; il rimescolamento dei 16 byte lo divide per 16; il mascheramento spezza ogni valore in parti casuali e rende nulla la correlazione di primo ordine, costringendo ad attacchi di ordine superiore: correlazione nulla non è indipendenza.',
      ],
    },
    {
      id: 'th-outline',
      level: 0,
      title: '2. Scaletta della presentazione (circa 5 minuti)',
      blocks: [
        {
          outline: [
            { time: '0:00', title: 'La consegna', text: 'Quattro punti: esplorare la correlazione, la sua relazione con la regressione, risolvere il problema dei minimi quadrati in a e b, e su un dataset qualsiasi calcolare le due rette di regressione e verificare che r è la media geometrica dei coefficienti di regressione.' },
            { time: '0:30', title: 'La correlazione', text: 'Dalla covarianza a r = Sxy/√(Sxx Syy); r è il coseno fra i vettori centrati, quindi |r| ≤ 1 per Cauchy-Schwarz. I limiti: Anscombe (stesso r 0,816, quattro forme), Y = X², le code pesanti (byte: 0,054 grezzi, 0,546 in logaritmo, Spearman 0,605), i miscugli, la causalità.' },
            { time: '1:20', title: 'Nel campione', text: 'La legge esatta di r di Fisher e la trasformazione z; il test t; la simulazione: copertura 94,0%, potenza 84,0%, livello 4,8%. I ranghi: Spearman e Kendall con l\'algoritmo n log n di Knight.' },
            { time: '2:00', title: 'Minimi quadrati', text: 'F(a, b) = Σ (y - a - bx)²: equazioni normali e hessiana definita positiva; oppure completando i quadrati, F = n (ȳ - a - b x̄)² + Sxx (b - b̂)² + Syy (1 - r²): minimo unico Syy (1 - r²). Ellissi e condizionamento: 6,8 milioni per Galton, 3,19 centrato.' },
            { time: '2:50', title: 'Due rette, un\'identità', text: 'Y su X e X su Y, entrambe per il centro, coincidenti per |r| = 1, orizzontale e verticale per r = 0. byx · bxy = r², quindi r = segno · √(byx · bxy): verificato su ogni dataset entro 1 ulp ed esattamente con BigInt. Galton: 0,646 · 0,326 = 0,459².' },
            { time: '3:40', title: 'r², inferenza, regressione verso la media', text: 'SST = SSR + SSE, R² = r²; il test della pendenza è il test di r. La regressione verso la media di Galton e la sua trappola nella sicurezza: da 2,10 a 1,05 deviazioni standard senza alcun intervento.' },
            { time: '4:20', title: 'Sicurezza e conclusione', text: 'NSL-KDD: variabili quasi doppioni (0,976). CPA su AES: la chiave è l\'ipotesi con la correlazione più alta, la retta di regressione migliore; i fantasmi, le tracce secondo Fisher (346), le difese. Verifiche: 77 su 77 contro SciPy, mpmath, le frazioni di Python e un porting in Python.' },
          ],
        },
        { note: 'Numeri da ricordare: dataset iniziale r = 0,546, byx = 0,592, bxy = 0,504, √(0,592 · 0,504) = 0,546; Anscombe r = 0,816, y = 3,00 + 0,500 x; Galton r = 0,459, pendenze 0,646 e 0,326, angolo 39,1°, p = 1,73 × 10^-49; byte r 0,054, in logaritmo 0,546, Spearman 0,605, Kendall 0,503; SciPy a 881 ulp; somme semplici Sxx = -4.294.967.296 con i millisecondi Unix; simulazione copertura 94,0%, potenza 84,0%, livello 4,8%; regressione verso la media da 2,10 a 1,05; CPA ρ = 1/3, fantasma κ = 3/16, 346 tracce, 16 byte su 16 con 300.' },
      ],
    },
    {
      id: 'th-questions',
      level: 0,
      title: '3. Domande probabili',
      blocks: [
        {
          qa: [
            { q: 'Che cos\'è il coefficiente di correlazione, e perché non basta la covarianza?', a: 'r = Cov(X, Y)/(s_X s_Y) = Sxy/√(Sxx Syy). La covarianza ha le unità di X per quelle di Y e la sua grandezza dipende dalla scala; dividendo per le deviazioni standard si ottiene un numero puro in [-1, 1], che non cambia con traslazioni e scale positive e si confronta fra dataset diversi.' },
            { q: 'Perché |r| ≤ 1, e quando vale 1?', a: 'r è il coseno dell\'angolo fra i vettori centrati x - x̄ e y - ȳ, quindi |r| ≤ 1 è la disuguaglianza di Cauchy-Schwarz. Vale l\'uguaglianza se e solo se i vettori sono paralleli, y - ȳ = b (x - x̄): tutti i punti su una retta, crescente per r = 1, decrescente per r = -1.' },
            { q: 'Correlazione nulla vuol dire indipendenza?', a: 'No. L\'indipendenza implica correlazione nulla (se i momenti esistono), non il contrario: Y = X² con X simmetrica ha Cov = E[X³] = 0 ma Y è funzione di X. Correlazione nulla vuol dire niente legame lineare. Per una normale bivariata la correlazione nulla implica l\'indipendenza.' },
            { q: 'Risolva il problema dei minimi quadrati.', a: 'Si rende minimo F(a, b) = Σ (y_i - a - b x_i)². Annullando le derivate parziali si ottengono le equazioni normali; la prima dice che la retta passa per (x̄, ȳ), e quindi b̂ = Sxy/Sxx, â = ȳ - b̂ x̄. L\'hessiana 2 [[n, Σx], [Σx, Σx²]] ha determinante 4 n Sxx > 0 e traccia positiva, quindi F è strettamente convessa e questo è l\'unico minimo.' },
            { q: 'Si può mostrare che è un minimo senza derivate?', a: 'Sì, completando i quadrati: F(a, b) = n (ȳ - a - b x̄)² + Sxx (b - b̂)² + Syy (1 - r²). I primi due termini sono non negativi e si annullano solo per b = b̂, a = ȳ - b̂ x̄; il terzo non dipende da (a, b) ed è il valore minimo, la somma dei quadrati dei residui Syy (1 - r²).' },
            { q: 'Perché le rette di regressione sono due?', a: 'Perché prevedere Y da X e X da Y sono problemi diversi: il primo rende minimi gli scarti verticali al quadrato, il secondo quelli orizzontali. Y su X ha pendenza r s_Y/s_X, X su Y ha pendenza s_Y/(r s_X) nel piano. Passano entrambe per il centro e coincidono solo quando |r| = 1.' },
            { q: 'Dimostri che r è la media geometrica dei coefficienti di regressione.', a: 'byx = Sxy/Sxx e bxy = Sxy/Syy, quindi byx · bxy = Sxy²/(Sxx Syy) = r². Le due pendenze e r hanno il segno di Sxy, quindi r = segno(Sxy) √(byx · bxy). Sulla pagina è verificato su dieci dataset in virgola mobile (0 o 1 ulp di distanza) ed esattamente, con l\'aritmetica intera: le due frazioni coincidono cifra per cifra.' },
            { q: 'Che cosa succede alle due rette quando r = 0? E quando r = ±1?', a: 'Per r = 0 la retta di Y su X è orizzontale, y = ȳ (X non aiuta a prevedere Y), e quella di X su Y è verticale, x = x̄: sono perpendicolari, il caso disegnato sulla lavagna. Per |r| = 1 coincidono. In mezzo l\'angolo soddisfa tan θ = (1 - r²)/|r| · s_X s_Y/(s_X² + s_Y²).' },
            { q: 'I due coefficienti di regressione possono avere segni opposti? Possono essere entrambi maggiori di 1?', a: 'No alla prima: hanno entrambi il segno di Sxy. Quanto alla seconda, il loro prodotto è r² ≤ 1, quindi non possono superare 1 entrambi in valore assoluto: se uno è grande l\'altro è piccolo.' },
            { q: 'Che cosa significa r²?', a: 'La quota della varianza di Y spiegata dalla retta di regressione: SST = SSR + SSE con SSR = r² SST. Nel dataset iniziale r = 0,546 spiega solo il 29,9% della varianza. La deviazione standard residua si riduce di √(1 - r²).' },
            { q: 'Come si verifica se la correlazione è significativa?', a: 'Se ρ = 0 e i dati sono normali, t = r √(n - 2)/√(1 - r²) ha legge t con n - 2 gradi di libertà. È esattamente il t della pendenza, b/SE(b): verificare β = 0 e ρ = 0 è lo stesso test. Per un intervallo su ρ, la z = atanh(r) di Fisher è quasi normale con varianza 1/(n - 3).' },
            { q: 'Perché serve la trasformazione z di Fisher?', a: 'La legge di r è asimmetrica e la sua varianza dipende da ρ, circa (1 - ρ²)²/n. z = atanh(r) è quasi normale con varianza 1/(n - 3) qualunque sia ρ: stabilizza la varianza, e intervalli e confronti fra correlazioni diventano semplici. È anche ciò che stima il numero di tracce di un attacco side channel.' },
            { q: 'Quando userebbe Spearman o Kendall al posto di Pearson?', a: 'Quando il legame è monotono ma non lineare, con punti anomali o code pesanti, o con dati ordinali. Spearman è Pearson sui ranghi; Kendall conta le coppie concordi meno le discordi. Sui byte grezzi di NSL-KDD Pearson dà 0,054, Spearman 0,605, Kendall 0,503.' },
            { q: 'Che cos\'è la regressione verso la media?', a: 'In unità standard la previsione della regressione è r z_x: con |r| < 1 è sempre più vicina alla media. Galton la trovò nelle altezze (pendenza 0,646), e vale nei due sensi (0,326 all\'indietro). È un effetto statistico della correlazione imperfetta, non una causa: nella sicurezza gli host scelti per i tanti allarmi sembrano migliorare il giorno dopo senza alcun rimedio.' },
            { q: 'Che cosa può andare storto numericamente nel calcolo di r?', a: 'La formula dei libri in una passata soffre di cancellazione catastrofica quando i dati sono lontani dallo 0: con i millisecondi Unix aggiunti alle x dà perfino Sxx negativo. Due passate con somme compensate, o l\'algoritmo di aggiornamento di Welford, la evitano. Su dati a coda pesante anche SciPy perde circa tre cifre (881 ulp); la pagina resta entro 1 ulp.' },
            { q: 'Come ha verificato l\'identità in modo esatto?', a: 'Ogni numero di un dataset è un decimale finito, cioè una frazione m/10^k. Con BigInt le somme n Σx² - (Σx)², n Σy² - (Σy)², n Σxy - Σx Σy sono interi esatti; le pendenze diventano frazioni ridotte ai minimi termini, il loro prodotto si confronta con r² ridotto a parte, e r si scrive con 30 decimali esatti con la radice quadrata intera. Questo controlla anche il risultato in virgola mobile: r è entro 1 ulp dal valore esatto.' },
            { q: 'Che cosa insegna il quartetto di Anscombe?', a: 'Che le statistiche riassuntive non bastano: quattro dataset con le stesse medie, varianze, r = 0,816 e retta di regressione hanno forme completamente diverse. Bisogna sempre guardare i dati e i residui.' },
            { q: 'Come si usa la correlazione in un dataset di rilevamento delle intrusioni come NSL-KDD?', a: 'Per trovare le variabili ridondanti: coppie con |r| vicino a 1, come rerror_rate e srv_rerror_rate (0,976), portano quasi la stessa informazione. La selezione delle caratteristiche basata sulla correlazione tiene quelle correlate con la classe e non fra loro; predittori correlati rendono anche instabili i coefficienti di regressione.' },
            { q: 'Come funziona la correlation power analysis?', a: 'Il consumo di corrente rivela il peso di Hamming dei valori intermedi. Per ognuna delle 256 ipotesi su un byte di chiave si prevede HW(S(p ⊕ k)) per ogni traccia e si correlano le previsioni con il consumo misurato: l\'ipotesi giusta ha la correlazione più alta, ρ = √(2/(2 + σ²)). Ripetendo per i 16 byte si ricava la chiave AES-128 con 16 × 256 ipotesi.' },
            { q: 'Perché la CPA colpisce l\'uscita della S-box e non lo XOR con la chiave?', a: 'Perché i modelli delle chiavi sbagliate sono correlati con quello giusto. Prima della S-box κ(d) = 1 - HW(d)/4: una chiave sbagliata in un bit tiene 3/4 della correlazione e il complemento ha lo stesso |r|. La S-box non è lineare, quindi dopo di lei il fantasma più forte ha solo κ = 3/16 e la chiave giusta emerge con molte meno tracce.' },
            { q: 'Quante tracce servono a un attacco?', a: 'Con la z di Fisher: le correlazioni della chiave giusta e del concorrente più forte hanno z con varianza 1/(N - 3) ciascuna, quindi N ≈ 3 + 2 z²_(1-α)/(atanh ρ - atanh ρ_w)². Con σ = 4 (ρ = 1/3) e il fantasma a 0,0625 sono circa 346 tracce con α = 10^-4; con un concorrente a correlazione nulla 234, la forma della regola di Mangard.' },
            { q: 'Dov\'è la regressione nella CPA?', a: 'Scegliere l\'ipotesi con r più alto è scegliere quella la cui retta di regressione del consumo sul modello lascia la somma dei quadrati dei residui più piccola, Syy (1 - r²). La pendenza di quella retta stima il guadagno del dispositivo (1,005 per un valore vero di 1). Gli attacchi di regressione lineare generalizzano con un coefficiente per ogni bit.' },
            { q: 'Che legame c\'è fra le contromisure e la correlazione?', a: 'Abbassano ρ. Il rumore lo divide per √(1 + σ²/2), quindi le tracce crescono circa con σ²; il rimescolamento dell\'ordine dei byte lo divide per 16; il mascheramento rende nulla la correlazione di primo ordine, ma non la dipendenza, che gli attacchi di secondo ordine sfruttano combinando due istanti.' },
            { q: 'Come ha controllato i numeri?', a: '77 verifiche sulla pagina: i dati contro i file originali; r, le pendenze e le cifre esatte contro le frazioni di Python; test, intervalli e correlazioni di rango contro SciPy 1.17.1; la densità di r contro mpmath; la S-box contro FIPS-197; le simulazioni e le tracce contro un porting indipendente in Python dello stesso generatore, dove l\'attacco correla direttamente sulle tracce.' },
          ],
        },
      ],
    },
  ],
};

// the sections start closed under a short summary, as for Homework #7
const THEORY = { en, it, collapsed: true };
export default THEORY;
