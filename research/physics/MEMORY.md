# Can a consonant keep ringing through a shared vowel and hum?

**Passive ringing is too short under the tested assumptions.** On a four-second Studio syllable, even a 100-fold response to the residual of a 35 Hz wide mode still forces at least **94.3%** travel on every probe. The same mechanism fails the Fourier test. More directly, all 44 measured rigid-airway transfer functions concentrated 99% of the squared response within **±45.12 milliseconds** of their individual peaks under the primary frequency window.

This is a test of one proposed memory. A consonant could alter posture, source, timing, breathing or attention throughout a vowel. Those would be continuing differences. The calculation cannot judge where a sensation occurs or how a mental pass works. [Physical observations](#how-long-does-the-difference-last) · [Test in Studio](#what-persistence-would-studio-need) · [Reproduction](#reproduce)

## Test specified before calculating these results

The [articulator measurements](CARRY.md) test whether the **posture** persists. A different possibility is that once the postures converge, the air still carries a memory of how each sound began. This exploratory check follows the [prefix bounds](PREFIX.md) and the [Dresden transfer-function comparison](SPATIAL.md). The studied widths, the app’s published trajectories and the previous results were known. No independent test of where a mantra is felt is available here.

Consider two utterances whose future airways, boundaries and excitation agree. For a fixed linear resonator the common input cancels in their difference. Test how fast a freely decaying difference disappears, and explicitly keep the case of a continuing difference in drive separate. Use three comparisons.

1. **Human time scale.** Use half-power bandwidths from [Hanna, Smith and Wolfe 2016, Table II](https://www.phys.unsw.edu.au/jw/reprints/HannaBandwidth.pdf#page=6) for R1–R4 through the lips in ten adults. Use both group means, glottis closed and phonating. Include the 35 Hz semi-open male vowel example in [Fujimura and Lindqvist 1971](https://www.ece.uvic.ca/~bctill/papers/numacoust/Fujimura_Lindquist_1971.pdf#page=9) and the 60 Hz first nasal formant for /m/ in [Fujimura 1962](https://doi.org/10.1121/1.1909142), [tabulated by Ding, Table 4–1](https://ufdcimages.uflib.ufl.edu/AA/00/04/00/71/00001/articulatoryspee00ding.pdf#page=84). Compare with hypothetical narrower modes down to 1 Hz. Calculate amplitude and energy decay, duration for a 20 dB drop and sensitivity to pass duration. Include a lossless control. Compare passive decay during actual labeled vowel durations on the French [PB2007](https://doi.org/10.5281/zenodo.6390598) VCV material from [the persistence analysis](CARRY.md). Give each retained recording equal weight. Use the labels only. No actual change in articulation or source is prevented in that material.
2. **Airway check.** Use the complex volume velocity transfer functions of all 44 rigid replicas and all 44 finite-element predictions from [Birkholz and colleagues 2020](https://www.nature.com/articles/s41597-020-00597-w.pdf#page=5), [Dresden data](https://doi.org/10.6084/m9.figshare.11897187.v1). Check concentration in time of the inverse transform around its own largest absolute sample. The unknown phase slope makes absolute arrival time unsuitable. Use a common 100–10,000 Hz window, with half-cosine ramps 100–300 Hz and 8–10 kHz to reject unmeasured bins. Repeat without ramps and with a narrower 150–3,500 Hz window with ramps ending at 300 Hz and beginning at 3 kHz. Compare time to cover 90%, 99% and 99.9% of squared response, the shares outside ±20, 50 and 100 ms, and both directions of time. Check a delayed ideal impulse and known damped resonances on the same frequency grid. Inspect the two open /a/ models separately. Report any late numerical or measurement tails. An output impulse response does not bound every possible internal state.
3. **Does the time scale suffice for the display?** As one explicit coupling assumption, after the Studio vowel landmark let changes of height and carrier amplitude from Studio be bounded *separately* by `min(1, G exp(−π B T u))`. Here u is the fraction of a pass elapsed since that landmark, T the duration in seconds, B the physical half-power bandwidth in hertz and G a dimensionless sensitivity. Test G = 1, 10 and 100. Also consider changes of height with the original radius and Studio’s area relation. Keep the entire risk of accumulated phase. Find guaranteed lower bounds on motion span and test whether a majority of retained power can be excluded for **every** allowed change, for each short spelling including the two alternatives at Brow. Allow earlier samples to vary freely at original cumulative energy or under the [original radius and phase bound](PREFIX.md). Use 128, 256 and 384 carrier intervals, the default 1,024 samples, and a finer 2,048-sample check at 256. Never let the regions enter the signal. Om keeps its original rise. If one of the five lower probes fails, either seven-position reading fails under the assumptions.

[Studio](../../STUDIO.md) offers 4–32 seconds per pass. The [default sound setting](../../src/studio/model.ts) is 10. Compare 0.25, 0.5, 1, 3, 4, 10 and 32 seconds for a **single syllable**. Short values are separate stress tests. None is a measured chanting duration. Quantify the bandwidth–time products that would defeat an exclusion, without treating an inconclusive bound as a success. Check analytical inequalities against independently integrated synthetic trajectories. All tests are offline. No new map or candidate parameter is selected from the results.

## Follow-up defined after seeing the impulse responses

A single spike does not cover how a consonant could excite the tract. Test **all finite waveforms** confined to a 150 ms history, with no further differences in drive. Use the same windowed and centered Dresden responses, observing the next 150 ms at delays of 20, 50, 100, 150 and 200 ms. Compare each delayed output energy with the largest possible simultaneous output energy from a same-duration input of the same energy in that same discrete filter. Bound both independently. Include conjugate-phase and hard-band-edge controls to measure sensitivity to phase direction and spectral truncation. A result for this one external channel does not bound wall displacement or a hidden mode in another channel.

Also invert the motion-span inequality. What product of bandwidth and time could still allow a span at most one quarter, half or three quarters? The widest of the five reference local paths spans 23.75% of the scale. Keep the seven earlier probes and all gains. These descriptive thresholds follow observation of the numerical results.

## Check the unknown sensitivity

The 100-fold example prompted one more test. Leave the mapping gain G **unspecified**. Use a necessary two-time inequality to calculate what gain is required for any quarter-height sweep to be possible, reporting base-10 logarithms because of the scale. Compare with direct interval overlap on the full vowel-to-nasal span at the predicted threshold and on either side. This concerns a mapping from a decaying mode envelope to the height prediction. A threshold detector or a system with its own memory can violate the envelope.

## How long does the difference last?

For an isolated mode let `s` be time in seconds. Suppose

`x″ + 2π B x′ + (2π f₀)² x = input`.

The normalized velocity response has magnitude squared `B² f² / [(f₀²−f²)²+B² f²]`. Its half-power frequencies are `(√(4 f₀²+B²) ± B)/2`, separated by B. If `B < 2f₀` the homogeneous roots have real part `−π B`. Thus the amplitude envelope falls by `exp(−π B s)` and its square falls twice as fast on a logarithmic scale. The instantaneous mechanical energy of a real oscillation can also vary with phase. [A speech-processing derivation](https://www.sgha.net/library/sspbook.pdf#page=177) uses this exponential to estimate the bandwidth. Converting a measured resonance width to the decay of one mode assumes an adequately isolated resonance.

Hanna and colleagues measured with the opening constrained by an impedance head. Their first four acoustic resonance means ranged from 45 to 95 Hz wide in the closed condition and 75 to 95 Hz wide in phonation. The low-frequency wall resonance is a separate measurement. Fujimura and Lindqvist’s semi-open, closed-glottis example is narrower. Ding cautions that the older /m/ estimate includes voice-source effects. These values give plausible comparison scales. They cannot establish a lower limit on the damping of every mode in a human.

| Half-power width B | Time to 10% amplitude | Amplitude remaining at 50 ms |
|---|---:|---:|
| 5 Hz, hypothetical | 146.6 ms | 45.59% |
| 35 Hz, semi-open example | 20.94 ms | 0.410% |
| 45 Hz, lowest closed mean | 16.29 ms | 0.0851% |
| 60 Hz, nasal example | 12.22 ms | 0.00807% |
| 75 Hz, lowest phonating mean | 9.77 ms | 0.000765% |

**Compare real durations.** Using just the labels from the PB2007 French speaker, the first two examples of each of 257 repeated symmetric vowel–consonant–vowel combinations gave 514 final vowels. Duration ranged from 170 to 460 ms with median 340 ms. For the 38 /a/ cases the median was 355 ms. Starting a 35 Hz mode at the beginning of each final vowel puts the median modeled amplitude at the vowel midpoint at `7.6 × 10⁻⁹` of its initial value. The largest is below `8.8 × 10⁻⁵`. These are calculated residuals. The [measured articulatory contrast](CARRY.md) has different units and can continue after the acoustic state would have decayed. French speech timing supplies no requirement on chanting.

**Changing geometry.** The same estimate holds conditionally for a modal difference vector y evolving as `y′=(iΩ−D)y`, even if Ω and D vary with time, provided Ω is Hermitian and D is Hermitian with every eigenvalue ≥ πB. Differentiating `‖y‖²` gives `−2y* D y ≤ −2πB ‖y‖²`. This permits mixing that preserves the chosen norm. Actual moving walls can do work, and a change in boundary conditions can alter the relevant norm. Neither the existence of that representation nor the required uniform damping was verified. If the source continues to differ by q, an additional term `∫₀ˢ exp(−πB(s−v)) ‖q(v)‖ dv` enters the upper bound. A constant difference in drive can maintain a difference indefinitely. [Source and filter interaction](https://pmc.ncbi.nlm.nih.gov/articles/PMC2677316/) gives a further reason to test that alternative.

### What the measured filters do

Use the [Dresden method and latency discussion, pp. 5–6](https://www.nature.com/articles/s41597-020-00597-w.pdf#page=5). The transfers go from glottal to lip volume velocity with a closed glottal termination convention. The source geometries came from two speakers. The printed walls are hard. Omit the dummy values outside the measured band. Reconstruct a Hermitian spectrum from linear magnitude and phase in radians on the stated 0.961304 Hz grid. Check every retained frequency against the text columns within 0.01 Hz. Zero-pad to 32,768 samples for the real inverse transform and circularly center the largest absolute sample. The sampled period is about 1.04 s. This can fold a very long response back into earlier times. A phase shift can also move energy across the center. Report the radius covering each mass fraction on both sides.

| Filter and window | Median 90% radius | Median 99% radius | Largest 99% radius | Median 99.9% radius |
|---|---:|---:|---:|---:|
| 44 measured, wide taper | 9.05 ms | 23.48 ms | 45.11 ms | 40.52 ms |
| 44 measured, rectangular | 8.97 ms | 27.14 ms | 45.71 ms | 44.03 ms |
| 44 measured, lower taper | 11.43 ms | 27.30 ms | 47.49 ms | 43.56 ms |
| 44 computed by the Dresden group, wide taper | 5.86 ms | 14.81 ms | 30.57 ms | 24.14 ms |

The two tense /a/ replicas have 99% radii of 13.49 and 15.56 ms. The lax /a/ pair has 15.78 and 17.49 ms. Across all measured models, median squared mass later than +50 ms was `3.30 × 10⁻⁴` of the total, compared with `6.37 × 10⁻⁸` before −50 ms. The maximum fraction outside ±100 ms was `9.75 × 10⁻⁵` rounded. Small tails deserve caution. **An instantaneous input–output law** already gives `9.94 × 10⁻⁵` outside ±100 ms when the spectrum is cut off sharply, compared with `2.31 × 10⁻¹²` with the wide taper. The numerical filter and the measured shape both influence these statistics.

### Could a specially shaped consonant excite a slow component?

Use impulse samples g at signed offsets from the center. For a P-sample input just before time zero, list the inputs backwards. At delay d the next P output values depend on that history through a matrix `M[j,k]=g[d+1+j+k]`, with j,k from 0 to P−1. Here P is 4,725 samples, approximately 150 ms, and d is rounded up to the next sample. No lag exceeds the half-period. With input squared norm one,

* output squared norm is at most `Σ |M[j,k]|²` by Cauchy–Schwarz,
* it is also at most the largest squared DFT magnitude of the filter restricted to the contributing lags. This follows by embedding M in the full circular convolution, with input reversal, zero padding and output restriction.

Use the smaller upper bound. For scale, divide by a **lower bound** on the best simultaneous output energy under the same input budget. Evaluate the concurrent matrix `A[j,k]=g[j−k]` on a unit-norm complex exponential at the strongest transfer bin. With a real filter, at least one of the real and imaginary components separately gives as good an energy ratio. This yields a conservative upper limit relative to the best concurrent excitation. It is not a fraction of any particular voice’s output.

| Gap after excitation | Median measured upper limit | Largest measured upper limit |
|---|---:|---:|
| 20 ms | 3.195% | 12.402% |
| 50 ms | 0.0673% | 1.079% |
| 100 ms | 0.000139% | 0.01670% |
| 150 ms | 0.0000137% | 0.000651% |
| 200 ms | 0.00000596% | 0.000573% |

Values rounded up, wide taper. At 100 ms, the largest bound with the lower taper is 0.01633%, and with the sharp cutoff it is 0.150%. Reversing the wide-filter phase sign puts the largest 100 ms bound at 0.000101%. The oriented result uses the published complex convention. Again the hard edges matter. For an ideal instantaneous law under the sharp cutoff this upper bound alone allows 12.93% at 100 ms. These are statements about **finite filters driven at one port**. A real consonant can supply distributed excitation and change the subsequent filter. A weak lip output does not rule out an internal pressure mode.

## What persistence would Studio need?

The physical bandwidth B appears only in the envelope. Write K for the carrier span in cycles per pass. Let `hᵢ` and `aᵢ` be the live height and square root of live area. After the modeled vowel at `tᵥ` impose

`|h′ᵢ−hᵢ| ≤ dᵢ = min(1, G exp(−πBT(i/N−tᵥ)))`.

This requires a common baseline and a map whose sensitivity to the residual state is bounded in full-scale units. A normalized state of size one is allowed **at** the vowel even if an earlier release would have given it time to dissipate. The assumption that this state controls a prediction in Studio is separate from any measured acoustic law. The physical checks above have no body landmarks as inputs.

### Motion without a Fourier assumption

At each sample the permitted heights form an interval. Intersect a candidate range of length s with every interval from the vowel through the nasal landmark. Even if the heights at different times could be chosen independently, a necessary span is

`s ≥ max(0, maxᵢ(hᵢ−dᵢ) − minᵢ(hᵢ+dᵢ))`.

At G = 100, any `BT ≥ 10.08` forces each spelling to cover **more than a quarter** of the scale. At 13.34 each travels more than half, and at 21.07 each travels more than three quarters. These are sufficient products rounded conservatively to hundredths. At 35 Hz and T = 4 the narrowest allowable span is already at least **94.32%** of the scale, compared with 5.94–23.75% for the five Local paths. A pass can still be officially shorter than full Om while having little localization.

The size of G need not be guessed for this comparison. Let `eᵢ = exp(−πBT(i/N−tᵥ))`. To achieve a span ≤ s every pair with `hᵢ−hⱼ > s` requires

`G ≥ (hᵢ−hⱼ−s)/(eᵢ+eⱼ)`.

The maximum is sharp for the independent-interval relaxation. A common interval [l,l+s] can be chosen if `max(hᵢ−G eᵢ−s) ≤ min(hⱼ+G eⱼ)`, also respecting `0 ≤ l ≤ 1−s` since every h is between zero and one. Capping the allowed discrepancy at one changes nothing for that height range. Evaluate in log space. Check directly at the resulting gain and on each side.

| Single-syllable duration T | Smallest log₁₀ G for any spelling | Largest log₁₀ G across spellings |
|---|---:|---:|
| 0.25 s | 1.63 | 1.70 |
| 0.50 s | 4.17 | 4.31 |
| 1 s | 9.55 | 9.86 |
| 4 s | 43.11 | 44.38 |
| 10 s | 111.07 | 114.25 |

Here B = 35 Hz and s = ¼. For example, two samples on Laṃ 0.243 and 0.372 passes after the vowel already require about 2.4 × 10⁴⁴ in this calculation at four seconds. Extrapolating a pole far below experimental noise floors is a consequence of the idealization. No such gains or tiny amplitudes have been measured. **Any separate memory in the readout breaks this model.**

### Can Fourier interference still give a majority?

Apply the [prefix argument](PREFIX.md) at cut j. The trial signal up to that cut may be any complex sequence with energy at most the live prefix energy. Alternatively allow any earlier motion satisfying the Studio height, area and trapezoidal phase law and the original radius cap, equal to one after the vowel. These are two different restrictions. Include every sample **before j** in either budget, even if j falls after the vowel. For the first class with an unknown cut require that no candidate cumulative energy at the checked cuts exceeds the corresponding original value.

For the remainder consider two amplitude conditions, both with the height bound above.

* **Amplitude** allows `|a′ᵢ−aᵢ| ≤ dᵢ` independently of height, staying between zero and one.
* **Angle** fixes radius at one and uses `a′ᵢ = √2 [h′ᵢ(1−h′ᵢ)]^(1/4)`. Minimum amplitude is at a permitted height endpoint. Maximum is at the permitted height closest to ½.

Each candidate has its original trapezoidal phase law after j. Rotate the whole candidate to align phases at the last retained sample. Backwards accumulation bounds the remaining phase difference by

`θᵢ = (πK/N) Σ_{k=i}^{N−2} (dₖ+dₖ₊₁)`.

If x is a candidate amplitude and aᵢ is the original, squared complex difference is at most

`(aᵢ−x)² + 4aᵢ x sin²(min(π,θᵢ)/2)`.

The maximum over an amplitude interval occurs at one of its endpoints by convexity. Sum these maxima on samples i ≥ j for a squared error budget E². This bound permits arbitrary oscillation of the discrepancies. The earlier input and phase can also vary.

Let C be the [prefix upper bound](PREFIX.md) on target power minus half the band power with the original suffix. Use a unitary DFT. If S is the sum of the prefix energy cap and the original suffix energy, the new gap is bounded by `C + √S E + E²/2` because the testing operator has norm ½. A negative value excludes the majority. Check cuts beginning at `ceil(Ntᵥ)`, separated by 1/256 of a pass up to 56%. One valid exclusion suffices. The test becomes no weaker as BT increases since every permitted interval contracts. Bisect BT in tenths up to 5,000 and recheck the first sufficient tenth with a norm margin over 10⁻⁶. The inequalities are analytical with floating-point evaluation. Failure to find a bound gives no passing path.

| Prefix budget, ending at G = 100 | Laṃ | Vaṃ | Raṃ | Yaṃ | Haṃ | Śaṃ | Ṣaṃ |
|---|---:|---:|---:|---:|---:|---:|---:|
| Energy, amplitude | 22.5 | 68.1 | 35.7 | 29.6 | 29.4 | 38.6 | 54.3 |
| Energy, angle | 22.5 | 70.1 | 35.8 | 29.6 | 29.4 | 38.7 | 54.8 |
| Radius, amplitude | 37.1 | 134.4 | 195.9 | 193.1 | — | — | — |
| Radius, angle | 37.2 | 147.9 | 229.6 | 213.9 | — | — | — |

Entries give sufficient **BT** products for exclusion at N = 1,024, K = 256, with dashes for inconclusive cases. Across all four grids, `BT ≥ 114.9` suffices for every energy-budget test at G ≤ 100. Under the radius budget, `BT ≥ 52.4` excludes **Laṃ** on every grid, enough to prevent either complete seven-region result. With 35 Hz and four seconds the product is 140.

**One concrete simulation.** As a sensitivity after specifying the bounds, blend Local into Studio independently in height and square root of area with Local weight dᵢ, equal to one before the vowel. This is a model of carrier amplitude and height, with no requirement that it preserve the prefix budgets. Test 86 distinct BT products from the stated clocks, widths and controls, three gains and three carrier spans, 774 dependent cases. Under zero damping all the five lower Local matches survive. At G = 1 no positive tested product retains all five. The largest passing products were 3.75 and 6 at G = 10 and 100 respectively. At products ≥ 35 none of the five passes individually. Neither sibilant gives an additional match. This conditional result is different from the all-trajectory exclusions.

## Reproduce

Use [the external cache instructions and data credits](REPRODUCE.md) for the Studio export, PB2007 archive and Dresden transfer tables. Run `python memory.py` here with the core dependencies. The only result file is `memory.json` in the external cache. It contains model calculations and aggregate values. The `pb` times are min, fifth percentile, median, 95th percentile and max. Its relative amplitudes are median, 95th percentile and max. The `dvtd` filter arrays are minimum, median and maximum across shapes. The carrier checks retain the two sibilants separately.

[The script](memory.py) tests the half-power frequencies and matrix exponential of the oscillator, invariance to a sample delay, Parseval’s identity, agreement within 1 ms with three ideal envelope-decay radii at 5, 35 and 75 Hz, and 27 small dense matrix controls for delayed excitation. It checks the phase error bound on 2,352 direct synthetic trajectories. The acoustic analysis uses only the transfer tables and timing labels. Applying it to the Studio display requires the additional coupling assumption.

**What would change this conclusion?** A measurable long-lived mode under matched input, an independent state that keeps track of an onset, or persisting changes in the airway or drive would call for another model. Recording the input and multiple sites through the same vowel and hum would help distinguish these cases. A reported location or a silent practice would need [its own observation](NEXT.md).
