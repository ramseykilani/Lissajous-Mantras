# Can any change confined to the onset rescue the spectrum?

**With the published ending and the same energy available before the vowel, no.** In the [Studio carrier](../../src/math/fourier.ts), even an arbitrary complex waveform before the vowel cannot put a majority of the retained spectral power in the assigned region of any of these probes. A second calculation lets the prefix spend extra energy by changing the oval. This still rules out all four semivowels if Studio’s radius envelope, phase rule and height–aspect relation are retained.

This is a conditional result about a mathematical display. No measurements of bodies or assumptions about human phonetics prove it. The 50% threshold is the [comparison criterion](../SWEEPS.md). A tall, narrow peak alone can still move into a proposed region.

## What remains fixed

* Use the full body axis, the published default timing of **each** syllable and its own sampled height and area from the short-a landmark until the end. The landmark is a pin in the [interpolated trajectory](../../src/math/sweep.ts). The model has no recording of vowel onset. The available prefix includes approach, contact and release up to that pin.
* In a pass of N samples at t = i/N, the first fixed sample is j = ceil(N tₐ). For Laṃ, Vaṃ, Raṃ, Yaṃ, Śaṃ and Ṣaṃ, tₐ ≈ 0.352113 and j = 361 at N = 1024. For Haṃ, tₐ ≈ 0.369863 and j = 379. No common cut across sounds is assumed. The [readings](../probes.ts) have a common numerical nasal target, with different IPA notation for the two sibilants. Their phonetic equivalence is unnecessary.
* Keep the carrier construction of each tail. Its overall complex phase can change arbitrarily, including the change due to the last trapezoid crossing the cut. A global rotation of the complete signal removes this one constant. It preserves every power. The proof allows unrestricted interference between the two pieces.
* Use the same guide for scoring and the same retained frequency interval for the denominator. With B carrier intervals, the retained bins are 32 through 32+B inclusive. The frequency at height h is 32+B h in cycles per pass. Neither physical hertz nor the voice’s pitch enters the argument.

For changes in vowel or nasal waveform, check the tail tolerance below. A different axis, scoring interval, time grid or signal definition requires a new calculation. The bound allows any internal prefix timing in the first test. The second test requires a time-dependent upper bound on the radius. Releasing the contact earlier can violate it. Neither test treats the shared motion as an incoherent additive power distribution.

## Results at N = 1024 and B = 256

The first two percentages use different denominators. The live share divides target power by retained band power. The tail column divides tail energy by whole-pass energy in time.

| Probe | Live target share | Energy from a onward | Upper bound at existing prefix energy | Necessary prefix energy relative to current |
| --- | ---: | ---: | ---: | ---: |
| Laṃ | 17.49% | 74.71% | 38.29% | 1.816× |
| Vaṃ | 17.44% | 73.45% | 41.85% | 1.517× |
| Raṃ | 15.46% | 76.70% | 37.59% | 1.909× |
| Yaṃ | 11.19% | 79.94% | 34.25% | 2.340× |
| Haṃ | 10.63% | 80.36% | 33.28% | 2.448× |
| Śaṃ | 10.56% | 73.84% | 40.26% | 1.637× |
| Ṣaṃ | 9.96% | 69.64% | 44.16% | 1.330× |

Percentage ceilings in the fourth column round **up**. The last column gives approximate necessary lower bounds for exceeding half the power. Spending more energy can still fail. The sibilants are alternate readings at Brow, so this table has seven spellings and six assigned regions. Om has its own rising reference.

The largest existing-energy ceiling was below 45.78% across the seven spellings, N = 1024, 2048, 4096 and B = 128, 256, 384. Also testing equal bands and equally spaced endpoints at N = 1024 kept all ceilings below 46.92%. These are separate finite numerical checks.

## Bound with an arbitrary earlier waveform

Let F be the unitary DFT. Use diagonal masks T for the target bins and G for the whole retained band, with T contained in G. Both are zero elsewhere. Let g be the fixed suffix padded with zeros before j and e any signal supported before j. Let R restrict a time signal to its first j samples. Write * for conjugate transpose. Studio uses another constant DFT normalization which cancels in power fractions.

For a proposed fraction λ between 0 and 1 define

~~~text
Q = F* (T − λG) F
c = g* Q g
v = R Q g
D = (g + e)* Q (g + e) = target power − λ × retained power.
~~~

Suppose ‖e‖² ≤ E, where the default E is the sum of the published areas before j. The largest eigenvalue of Q is 1−λ. Expanding the quadratic form and using Cauchy–Schwarz on the cross term gives

~~~text
D ≤ c + (1−λ) E + 2 √E ‖v‖.
~~~

A nonpositive upper bound rules out a target fraction greater than λ. An empty retained band has no normalized spectrum and cannot pass. We solve the scalar equality for a ceiling and evaluate the inequality there. For λ = ½ and c < 0, a majority requires

~~~text
√E > √(4 ‖v‖² − 2c) − 2 ‖v‖.
~~~

This argument does not restrict the prefix’s shape, pitch, instantaneous rate, phases, number of extrema or allocation of its available energy. A search over possible onsets cannot evade it within these assumptions.

## Allow changes in energy from the oval

The second test permits the highest energy compatible with the published upper radius rᵢ. Use the initial radius up to the consonant pin, even if Studio would apply an extra fade. From the consonant to the vowel, let it open to 1 by the existing half cosine. [prefix.py](prefix.py) recovers the starting radius from the first half of the published release and checks it against the full prefix. It is about 0.53333 for the four semivowels and 0.73333 for the other three spellings. This uses no body labels.

First grant the area of a circle at each time as a bound on the available power, so ‖e‖² ≤ Σ rᵢ². Now also use the connection between phase and area. For each i before j, set aᵢ = |eᵢ|, δᵢ = hᵢ − ½ and dᵢ = rᵢ² − aᵢ². The full-axis [ellipse equation](../../src/math/ellipse.ts) implies

~~~text
aᵢ² ≤ rᵢ² √(1 − 4δᵢ²)
dᵢ ≥ 2 rᵢ² δᵢ²                 since √(1−x) ≤ 1−x/2.
~~~

Using this inequality requires height to follow aspect in that prefix. A separately assigned spatial focus can break it. The [carrier phase](../../src/math/fourier.ts) accumulates the trapezoidal average of height. It must continue through zero-area samples without a reset. Compare e to a delayed copy rotated at the circle frequency fᶜ = 32+B/2. Use lag L = N/512, or two samples at the default. Define the circular difference

~~~text
(Δe)ᵢ = eᵢ − exp(2π i fᶜ L/N) eᵢ₋ₗ.
~~~

Here the i in the exponential is the imaginary unit. To derive a bound, set α = π B/N and K = maxᵢ rᵢ/rᵢ₋ₗ over interior pairs. The cap is positive and nondecreasing. For a pair of prefix samples L apart,

1. The squared amplitude difference is at most 2(rᵢ−rᵢ₋ₗ)² + 2(dᵢ+dᵢ₋ₗ). This uses (rᵢ−aᵢ)² ≤ dᵢ and nonnegative rᵢ−aᵢ.
2. The remaining contribution to the squared complex difference is 2aᵢaᵢ₋ₗ(1−cos θ), with θ = α Σ wₖδₖ and trapezoid weights 1,2,…,2,1 across the pair. Their sum is 2L. Use 2(1−cos θ) ≤ θ², weighted Cauchy–Schwarz, and aᵢaᵢ₋ₗ ≤ K rₖ² for each intermediate k. This gives at most α² L K Σ wₖ dₖ.
3. Sum over interior pairs. The total weight on any dₖ in the second term is at most 2L. The first and last L samples of the zero-padded prefix each add at most their squared radii at the edges.

It follows that

~~~text
κ = 4 + 2 α² L² K
C = 2 Σᵢ₌ₗ…ⱼ₋₁ (rᵢ−rᵢ₋ₗ)² + Σ(first L and last L) rᵢ²
‖Δe‖² ≤ κ Σ dᵢ + C
‖e‖² + ‖Δe‖²/κ ≤ Σ rᵢ² + C/κ.
~~~

This is a quadratic budget e* P e ≤ U. For the circle-only bound P is the identity and U = Σ rᵢ². For the phase-aware bound the Fourier eigenvalues of P are

~~~text
pₖ = 1 + 4 sin²(π L (k−fᶜ)/N) / κ
U = Σ rᵢ² + C/κ.
~~~

Set λ = ½ in Q. Pick any μ strictly greater than the maximum of (Tₖ−λGₖ)/pₖ. The restricted matrix H = R (μP−Q) R* is positive definite. Completing the square gives a certificate for every admissible e,

~~~text
D ≤ c + μ U + v* H⁻¹ v.
~~~

The surplus over that maximum is 0.005 for the circle bound and 0.001 for the phase-aware bound. Both are conservative numerical choices. They affect tightness, never the vowel trajectory or the assigned regions. The following numbers are upper bounds on D in unitary DFT energy units for the Studio guide at N = 1024. A negative value excludes a majority. A positive value leaves the question open.

| Constraint and B | Laṃ | Vaṃ | Raṃ | Yaṃ | Haṃ | Śaṃ | Ṣaṃ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Circle, 256 | −15.63 | −8.39 | −8.99 | −10.44 | 29.41 | 24.16 | 24.16 |
| Phase and area, 128 | −21.47 | −3.11 | −6.91 | −7.94 | 28.98 | 20.73 | 20.73 |
| Phase and area, 256 | −28.60 | −15.00 | −10.39 | −10.97 | 26.39 | 13.35 | 13.35 |
| Phase and area, 384 | −31.15 | −15.22 | −11.95 | −11.22 | 24.63 | 10.89 | 10.89 |

The four semivowel exclusions hold for all nine N and B combinations with the Studio guide. Alternative guides can change this second result. In particular the 128-interval, evenly spaced endpoint check for Vaṃ is inconclusive.

## How much change in the ending is covered?

Let A < 0 be any upper bound above on the half-power gap D. Keep the same prefix constraints and add a perturbation u supported on the tail, after allowing a common phase rotation. Since ‖Q‖ = ½ and e and g have disjoint support, for S = ‖g‖² + E we have

~~~text
‖g + e‖² ≤ S
D(g + e + u) ≤ A + √S ‖u‖ + ½ ‖u‖².
~~~

Here E is the prefix energy cap used in the calculation. Use Σ rᵢ² for the last two tests. The majority is still excluded when

~~~text
‖u‖ / ‖g‖ ≤ (√(S − 2A) − √S) / ‖g‖.
~~~

With the existing prefix energy, N = 1024, B = 256 and the Studio guide, the right side exceeds **6% for every spelling** and **8% for the lower five**. When the oval changes power under the phase and area constraints, it exceeds 2.8% for the four semivowels. These are relative errors in a complex time signal. They give no direct tolerance in height, duration, physical pitch or perceived location. A small height change over many samples can accumulate a large phase error.

The cut j is fixed for all these inequalities. For a different question, [persistence.py](persistence.py) moves the cut later, carrying along the exact energy in the added segment. It separately checks impossibility and exhibits feasibility within its relaxed signal class.

## Reproduction and boundaries

After generating `studio.json` with [the export script](../export.mjs), run `python prefix.py` from this directory. The output is `prefix.json` in the cache. The script also checks the published, dental-only and cubic trajectories against the calculated envelopes and suffixes. The calibrated historical model changes the suffix. The local model changes the vowel path throughout. Both are outside the bound.

The derivation is analytic. Evaluations use floating-point arithmetic. A Toeplitz solve computes H⁻¹v, then a separate FFT multiplication checks the residual. For an approximate solution x, its contribution to the bound is increased by ‖v‖ ‖Hx−v‖ divided by the smallest full circulant eigenvalue, plus 10⁻⁸. The largest residual norm was below 3 × 10⁻¹⁴. The bound itself covers every permitted prefix without searching a path grid.

The script also tries to falsify the derivation. It compares power with the Studio-compatible transform and checks the matrix solve against 63 explicit dense Fourier calculations with synthetic inputs. It computes both direct time differences and spectral penalties in 180,000 four-sample cases. These include abrupt radius steps, skipped samples, every admissible interior lag, rapid height reversals and exact equality at a constant circle. A further 54 constrained local searches try to maximize the budget violation using continuous heights and radii. These numerical checks supplement the inequalities.

Two negative controls deliberately violate the assumptions. With r = 1, N = 1024, j = 361, B = 128 and L = 2, a constant circle attains the lag budget. Suppressing the middle sample and introducing a phase jump of π immediately afterwards exceeds it by about 0.146. Keeping unit area throughout while using h = 0.1 exceeds it by about 26.2. These examples break the phase-aware bound only. They make no prediction about a target region.
