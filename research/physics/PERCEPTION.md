# Does an auditory representation predict a seven-part pattern?

**The auditory proxies sometimes recover a rising Oṃ. None put all five lower syllables in the expected order.** In the isolated exercises the primary auditory model gave each of the seven consonant probes and both Oṃ examples a median excursion equal to the entire permitted sound range. The result was partly due to clipping, just as a meter can hit both stops.

An additional mathematical test asked whether some *other* choice of transfer could save this explanation. Even granting arbitrary gains from any of 19 auditory channels to any set of sites, the model could concentrate **at most 24.36%** at the weakest of the five intended sites on the primary equal-time profiles. With very fine raw spectral input it could instead exceed 69%. This fit used very selective filters and failed when challenged across window choices. The same procedure could separate seven unrelated controls. These are constraints on specific measurements and transformations. They leave sensory integration, felt location and mental practice open.

[Plan and data credits](#plan-of-26-december-2026-utc) · [Code](perception.py) · [Use the same inputs](REPRODUCE.md)

## A test with a known direction

Consider the critical-band approximation in the plan below. It emphasizes frequencies important to hearing, averages over adjacent frequencies and compresses power. A moving distribution of activity can be projected onto the line from independent A to M reference distributions. Comparing the **quantiles** measures displacement along frequency. Comparing the **19 channel values directly** measures the change in their weights. Neither projection has access to any target height.

The primary comparison uses Aruna’s separate short A and initial M, 40 ms Hann windows, −30 dB edges, and full spectra. All figures in the table are percentages of the proposed height scale or the corresponding spectral power. The candidate paths use the projection of each frame, with half-cosine interpolation. The power is from the simulated carrier in cycles per pass. Ordinary sound energy in Hz enters only upstream.

| Quantile projection | Laṃ | Vaṃ | Raṃ | Yaṃ | Haṃ | Śaṃ | Ṣaṃ |
|---|---:|---:|---:|---:|---:|---:|---:|
| Average position | 65.6 | 51.9 | 49.5 | 69.9 | 45.6 | 33.1 | 25.5 |
| Median excursion | 95.0 | 95.0 | 95.0 | 95.0 | 95.0 | 95.0 | 95.0 |
| Peak position | 97.3 | 2.7 | 2.7 | 97.3 | 2.7 | 2.7 | 3.1 |
| Power in proposed region | 15.1 | 20.6 | 20.0 | 10.5 | 10.6 | 1.8 | 4.1 |

The unused vowel U sits between A and M here, with a raw projection of .353. I overshoots at 1.149. In this same comparison **53.0%** of the 1,003 projected frames across the exercises and both Oṃ examples landed at a limit. Neither endpoint is evidence that vibration reached a body location.

**The upper pair matters.** With the same settings, compare the observed Oṃ examples and projections. The four quarters are averages over time. The last third retains the oscillator phase from the full pass. These are acoustic trajectory predictions, separate from the [fixed geometric calculation](DIRECT.md).

| Projection and speaker | Quarter positions (%) | Brow, full power | Brow, last third | Crown, last third |
|---|---|---:|---:|---:|
| Quantiles, Aruna | 31.5 → 7.8 → 64.2 → 91.3 | 17.6% | 82.5% | 5.8% |
| Quantiles, Dutta | 44.7 → 30.4 → 75.7 → 39.4 | 5.6% | 1.8% | 0.1% |
| Channel values, Aruna | 25.0 → 36.6 → 80.5 → 83.6 | 31.3% | 75.1% | 1.0% |
| Channel values, Dutta | 55.3 → 59.8 → 71.6 → 49.8 | 10.2% | 2.5% | 0.1% |

The channel-value projection gives a broad rise and a strong final-third Brow share in Aruna's exercise. It ends below Crown. Switching just the quantile projection’s edges to the central 98% of cumulative frame power puts **98.1%** of the final third in Crown on both examples. Both have saturated the projection there. Neither interpretation identifies the start of an actual hum. Dutta's longer recording also includes background. [Independent timing test](ONSET.md).

## How much transferred?

For each isolated input, 12 edge and window settings × 4 auditory front ends × 3 input tilts × 2 M calibrations × 4 coordinates × 2 area weights = **2,304** evaluations. Position is the same under both area weights. Each connected analysis uses the one existing extraction and one separate scholar calibration, giving 96 evaluations. The two versions of the exercise spectra compare the same examples. These are sensitivity checks, with repeated data and dependent calculations.

| Source and calibration | Five means in order | Most of five with peak and majority | Most also smaller than Aruna’s Oṃ | All five smaller than Aruna’s Oṃ |
|---|---:|---:|---:|---:|
| Exercises, direct, own A–M | 0/2,304 | 2 | 2 | 14/2,304 |
| Exercises, reconstructed, own A–M | 0/2,304 | 2 | 1 | 4/2,304 |
| Exercises, reconstructed, scholar A–M | 0/96 | 2 | 2 | 32/96 |
| Connected scholar, held-out texts | 0/96 | 0 | Unavailable | Unavailable |
| Other-source connected speech | 0/96 | 1 | Unavailable | Unavailable |

* Only three direct evaluations attained two full matches. Each used the Euclidean channel-value projection **without compression** and the pressure-sensitive area. Even the highest minimum regional share among the 2,304 direct evaluations was 19.57%. Neither possible sixth sibilant nor the separately tested connected cluster could complete the map when the shared lower five failed.
* Aruna's exercise had increasing quarter means spanning bottom to top thirds in 542 direct evaluations. In 19 of those, Brow had most final-third power and the recorded endpoint was in Crown. None also made all five shorter. Dutta’s example, evaluated on Aruna's axes without a personal calibration, never passed the broad rise test, and no direct setting put all five within narrower excursions than his. The proposed alternative of one upper Om plus silence still requires the lower sweeps.
* The primary reconstruction's median total-variation error in channel mass was .0119 over 1,003 frames. Its 95th percentile was .0169. Median absolute projected-height error for the quantile method was zero, but the 95th percentile was .0475 and the maximum .1384. The scalar sharpness proxy differed by as much as .621 of the full scale. Proximity in the input spectrum need not give reliable height, especially when the A–M denominator is small. Hence the separate direct and reconstructed rows.
* On held-out connected references, U landed between A and M in 64/96 scholar and 84/96 other-source comparisons. I also did so in 68 and 82. This control challenges the specificity of the middle vowel. A standalone Om was absent from both sets.

### Could a different brightness scale do it?

Take the mean location of activity on **any** monotone set of 19 weights, before clipping. Use the same weights across recordings, but give each of the three sources freedom even to choose its own direction. For increasing weights with a total increase of one, let w be the nonnegative increments summing to one. Form D from differences of class means of the 18 upper-tail probabilities. Adjacent separations then equal Dw. For any probability vector v over the required separations,

    min(Dw) ≤ vᵀDw ≤ max(vᵀD).

The program searches for w and v, then checks both bounds directly. For the shared reconstructed primary profiles, the best possible worst adjacent difference was **−.00252** for the requested five. **All 120 orders failed**, each allowed its own scale. This points to cross-source disagreement affecting the whole family, rather than a special difficulty with just this target order. The requested order also failed every combination of the four auditory front ends, three input tilts, four time windows and inclusion or omission of A–U–M constraints. The highest upper bound was below −.000006. This diagnostic covers means of unclipped linear readings. Clipping individual frames, using the full distributions in nonlinear functions, or changing the weights across sources falls outside the statement.

## Give the transfer every advantage

This separate calculation uses **sound power**, with no assumptions about the geometry of the oval, carrier phase, or assignment of spectral peaks. Imagine sending every input channel to every region with any chosen nonnegative intensity gain. There is no penalty for selecting only a few frequencies, even after seeing the desired answers. Allowing unused regions cannot improve the bound because they only add to the denominator.

Each value below is the highest simultaneously attainable **minimum** assigned share for five average profiles, to the precision shown. Normalize each frame’s input profile, then combine the frames either equally or in proportion to their measured power. The fine input uses its integrated 80–7500 Hz power for this weighting. The others use the original broadband frame levels. Normalize at the example level, weight examples or texts equally within each sound, and only then apply a common transfer. In the time-specific columns the transfer can also depend on the time index, allowing a different response at each of the 17 frames.

| Input from the isolated exercises | Equal time | Level weighted | Time-specific, equal | Time-specific, level weighted |
|---|---:|---:|---:|---:|
| 19 auditory channels, weighted and compressed | 24.36% | 26.15% | 33.94% | 52.82% |
| Same, omit equal-loudness weighting | 24.45% | 26.14% | 34.64% | 53.24% |
| Same, omit compression only | 33.32% | 37.11% | 66.29% | 73.28% |
| Same, omit both | 38.20% | 36.74% | 68.87% | 77.90% |
| Fine grid of 743 raw powers | 70.92% | 69.36% | 94.80% | 96.42% |

The 52.82% value drops to 47.11% with Śaṃ as a sixth sound and 49.96% with Ṣaṃ. On the held-out scholar samples the primary compressed profiles gave at most 32.40%, even allowing time-specific gains and level weighting. The other-source set gave at most 43.57% in that case. The cluster alternative Kṣaṃ gave at most 31.50% for six in the scholar set. This comparison has no access to a complete Om in connected speech.

**Allow individual differences.** Suppose each individual output is normalized *after* applying the transfer. If each class has a mean assigned share above half, at least one recording of each must individually be above half. So allow a different transfer for each of all 1 × 10 × 6 × 9 × 3 = 1,620 lower-five tuples. Across every tuple, all twelve duration and edge analyses and both time-averaging rules, even the largest upper bound with the primary 19-channel input was below **29.17%**. With separate responses at each instant the primary equal-time case still fails in every tuple (maximum upper bound 46.10%), but using both level and time-specific gains admits solutions in every tuple. Thus the restriction on time dependence matters.

### Why the fine-resolution exception is insufficient

**The fit is real and nonspecific.** The primary optimal transfer on the raw class averages used a single spectral sample per site with a 24.33 dB difference between the strongest and weakest active gains. It gave every class 69.36%. Separately optimizing every individual outcome together gave all 29 above 51.65%. Including either extra sibilant still permitted every recording above 50%. But the same unrestricted fitting also put all **26 recordings of seven unrelated controls** over 53.96% in seven separately assigned regions. Permuting the output columns would simply assign any other order. There is no anatomical principle selecting which column should be Root.

**Transfer test.** On the common reconstructed auditory input there were 96 directed transfers between sources (4 front ends × 2 time weights × 2 time resolutions × 6 directions). The mean-profile fit put all five over half on the training side of 28 transfers. On the receiving side none of 96 put more than two over half. The highest minimum receiving share across all 96 was 25.81%. Adding either sibilant gave at most two of six majorities on the receiving side. This tests the reported favorable solutions. Some other fitted matrix could transfer differently.

**Change the extraction.** On the raw 743-channel inputs, separately fitting each of the 12 combinations allowed all 29 recordings to pass every time. The single matrix fitted to all 29 in the primary case never replicated all 29 in any other combination. The lowest count was 16/29, using 25 ms windows and 1–99% power edges. Solving *simultaneously* across the 12 combinations gave an upper bound of 49.41% for the weakest recording and setting. The next check eliminates the possibility that an intervening frequency could rescue it.

### What about frequencies between samples?

Two versions of this question have different answers. The proofs use the sampled frames themselves, keep their time locations fixed and apply to nonnegative power transfers over 80–7500 Hz. They are numerical certificates with analytic interpolation bounds, without directed-rounding interval arithmetic.

1. **Arbitrarily selective transfer.** On each frame, let x be the real Hann-windowed speech samples. Its power at angular frequency θ is a finite cosine series. Coefficient zero is the sum of squared samples. Coefficient k > 0 is twice the sum of products of samples k apart. Sum those coefficients over the 17 frames. The posterior ceiling in the plan extends to individual recordings and extractions by adding the weighted profiles belonging to the same sound. For an upper bound β it suffices that β times the total weighted power minus each sound's own weighted power stays nonnegative at every frequency. The solver chooses weights only on the 10 Hz grid. The check then evaluates each **difference polynomial** on a separate 0.5 Hz grid. In a half-grid interval take h = π/32000 in radians per sample. Subtract the sum of absolute Taylor terms of orders 1–7 at h and the remainder bound sum over k of |aₖ|(kh)⁸/8!, where aₖ are its cosine coefficients. For all twelve extractions together, β = .49723713 suffices. The minimum checked slack exceeds 4.47 × 10⁻⁹ in the normalized coefficients, with a Taylor remainder below 1.87 × 10⁻²⁰. The smaller set of 25 and 40 ms with −30 dB and 1–99% gates already excludes a simultaneous majority, at β below .49946. Adding settings need not tighten a particular witness.
2. **A fixed shape and reference auditory bandwidth.** Restrict to the primary 40 ms, −30 dB extraction. Apply the symmetric auditory filters in the follow-up plan at **all** continuous centers c. Now allow any nonnegative transfer from those filters to the sites. The table below shows the effect of bandwidth. The auditory bandwidth expression is motivated by [Glasberg and Moore’s notched-noise measurements](https://pubmed.ncbi.nlm.nih.gov/2228789/). An actual listener's filters can vary with level and frequency.

| Bandwidth relative to B | Best minimum on the five pooled profiles, 10 Hz grid | All 29 individually, same grid |
|---|---:|---:|
| Zero, unsmoothed | 69.36% | Feasible |
| ¼ | 58.99% | Feasible, demonstrated minimum 50.006% |
| ½ | 52.00% | Excluded, at most 48.72% |
| 1 | 45.02% | Excluded, at most 46.29% |
| 2 | 36.19% | Excluded, at most 40.90% |

The two columns use different checks. The first brackets the optimum tightly with matching lower and upper witnesses. The second simply resolves the 50% question using explicit feasible gains or a conservative upper bound. Optimizing the weakest pooled result can hide individual failures. At B, 1,244 of the 1,620 single-example tuples could reach a majority on the 10 Hz grid when fitted individually.

For continuous B-width filters, partition both frequency and filter center into 1 Hz intervals. Integrate each nonnegative raw power series exactly over each frequency cell, using the center cosine times the corresponding sinc factor for each harmonic. For a source frequency f and center c the filter weight is monotone in each coordinate on either side of f = c. The extreme weights on each cell pair occur at opposite corners or on the diagonal. Multiply the desired group's cell powers by the *largest* weight and the remaining groups' powers by the *smallest*. Apply the posterior bound to those sums. This gives **47.08%** as a conservative upper bound for the weakest of 29 even with continuous source frequencies and centers. The check at twice B and 2 Hz cells gives 43.74%. The whole-band integral and the sum of cell integrals differed by less than 3 × 10⁻¹⁵ in the normalized calculation.

The continuous limits are conditional on how the recordings are represented. The first requires stability to window and edge variation. The second requires a specific frequency smoothing, with all sites sharing the same bank. Either can fail for phase-dependent within-window interactions, different vocalizations, nonlinear neural processing, or a signal not represented in these recordings. No inference about whether a practitioner can feel at a particular point follows.

## Reproduce the comparison

From this folder run `python perception.py` after [preparing the speech cache](REPRODUCE.md). It takes about two minutes on the reference machine with the numerical thread counts set to one. It writes `perception.json` in the external cache. Use `primary` for the first table, `summary` and `isolated` for projection results, `orders` and `permutations` for the monotone check, `bounds` and `edgeBounds` for the unrestricted transfers, `xcheck` for cross-source transfer and `follow` for continuous tests and the raw-power exception. No phoneme label or body region sets a filter weight. Only A and M identify the reference endpoints. The optimization checks deliberately see the labels to test impossibility and never feed the published instrument.

The code checks exact controls with known channel overlap, compares direct numerical integration with the quantile antiderivative and evaluates both sides of the matrix bounds independently. In a separate numerical spot check, calculating spectra directly from complex exponentials at 124 frequencies reproduced the autocorrelation series to less than 9 × 10⁻¹⁶ absolute error on the normalized examples. Repeated parameter settings and all tests drawing on the same voices must not be counted as independent evidence.

## Plan of 26 December 2026 UTC

This is exploratory. I know the proposed assignments and earlier results in [RULERS](RULERS.md), [SPEECH_AXIS](SPEECH_AXIS.md), [MANIFOLD](MANIFOLD.md) and [CALIBRATION](CALIBRATION.md). The following choices precede the calculation of new scores. Test whether a distribution across the ear's frequency channels supports a broad rising Om plus narrower and specifically located syllables. A signal at the ear is distinct from the contact-vibration signal or felt experience. A comparison of recorded speech in this note cannot settle the latter.

### Sources and separation

Use the [A. K. Aruna exercises](https://upasanayoga.org/SG-Tutor.htm) for noncommercial research under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Keep [Tito Dutta’s example](https://commons.wikimedia.org/wiki/File:Om.ogg) (CC0) separate. Reuse the exclusions and de-duplication in [ISOLATED](ISOLATED.md). There is only one Oṃ from each source. The reading exercises have 1, 10, 6, 9 and 3 utterances for Laṃ, Vaṃ, Raṃ, Yaṃ, Haṃ, one each for Śaṃ and Ṣaṃ, and 26 controls from seven other spellings. Neither isolated reader supplies Kṣaṃ. Aruna's independent short a and initial m of ma exercises define the isolated calibration. Keep U and I outside it. Also try M from the explicit endings of kam, tam, dam, gam, sam. Dutta supplies no calibration of his own.

Transfer to connected Sanskrit using the text split in [manifold.py](manifold.py) with [Su-śrotā](https://huggingface.co/datasets/prathoshap/sushrota-sanskrit-asr-data) from Prathosh A. P., IISc Bengaluru, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Include simple consonants plus written anusvāra and the cluster Kṣ before anusvāra with the nasal agreement filter from [speech_frames.py](speech_frames.py). The test sets supply 574 and 92 events. Keep the scholar references from 853 text groups with no extracted event for the A and M calibration. Freeze it for all the held-out scholar and other-source speech, then also try it on the reader's exercises. No speaker-independent claim follows from text separation. The other-source partition supplies only the first five, and neither connected set supplies a standalone Om. Never fill a missing sound with a match.

### An auditory shape

[Hermansky's perceptual linear prediction analysis](https://pubmed.ncbi.nlm.nih.gov/2341679/) motivates a critical-band spectrum, frequency-dependent sensitivity and power-law compression. Use those front-end principles to compare *normalized spectral shape*. This analysis stops before the predictive filter. It is neither a calibrated loudness measurement nor a complete auditory model. Write f for Hz and z = 6 asinh(f/600). Use 19 centers j = 1,…,19 in this Bark approximation. As in [D. Ellis's Bark filters](https://www.ee.columbia.edu/~dpwe/resources/matlab/rastamat/fft2barkmx.m), for d = z − j use power weight 10 to the exponent min(0,d + .5,−2.5(d − .5)). Multiply each band sum by the [Kaldi equal-loudness weighting](https://kaldi-asr.org/doc/mel-computations_8cc_source.html#l00311) at center frequency fⱼ, with x = fⱼ².

    E(x) = [x / (x + 160000)]² (x + 1440000) / (x + 9610000)
    qⱼ = (Eⱼ sum_f filterⱼ(f) power_f)^α / sum over all j of that numerator

Primary α = 1/3. Compare all four combinations of α in {1/3, 1} and E on or off. These are controlled alternatives. The normalization cancels fixed gain. Unknown frequency response, coding and noise remain important. As a sensitivity check add ±3 dB per octave to input powers. The slope is a stress test. It is unrelated to target coordinates.

Use the [same isolated extraction](isolated.py) at 17 chronological samples, primarily 40 ms Hann and −30 dB edges. Repeat at 25 and 60 ms and the other three established edges. Dutta’s edges can include trailing background. Report the cumulative-power check separately. Keep the 80–7500 Hz passband for all conditions. For connected speech only relative log powers from 40 area-normalized triangular Mel bands remain. Interpolate *linear* power density on the original 10 Hz grid, extending nearest values at the two ends. Compare the same approximation to direct spectra for the exercises. Analyze any strong discrepancies. The resulting normalized q can be used without knowing absolute SPL.

### Direction and motion

1. As primary, treat moving an excitation from one critical band to a nearby band as less change than moving it far. Use [one-dimensional quadratic optimal transport](https://jmlr.csail.mit.edu/papers/volume23/21-0059/21-0059.pdf#page=5). A histogram qⱼ puts mass at j. Its inverse cumulative function Q is the frequency index below which a given fraction of the mass lies. Compute the exact square-integrable projection of Q onto the segment between A and M, using the integral of (Q − Qₐ)(Qₘ − Qₐ) divided by the integral of (Qₘ − Qₐ)², clipped to [0,1]. Use equally weighted averages of quantile functions as reference endpoints. On isolated references average frames 4 through 12 for the vowel and 1 through 4 for initial M or 12 through 15 for final M. In connected speech average reference instances within text, then texts. This is a test of a frequency-displacement geometry. Its perceptual or interoceptive meaning is unknown.
2. Compare the mean channel index and its sharpness-weighted form using g(j) = 1 below 15.8 and .85 + .15 exp(.42(j − 15.8)) above, averaged as sum of j g(j) qⱼ. Only the [frequency weighting](https://www.mathworks.com/help/audio/ref/acousticsharpness.html) is borrowed from a sharpness model. No absolute calibration or unit of sharpness is implied. Compare Euclidean projection of the 19 channel powers q onto the reference segment as well. Apply the same A–M line projection to both scalars, oriented only by independent A and M. Report U and I using these projections. Check non-probe A and M order on held-out connected references. Rising Om stays fixed as a requirement. A proxy with falling Om fails this test.
3. In every case take h = .025 + .95 times the clipped projection. Use the existing [interpolation, area and transform](acoustic_path.py) with both fixed radius law and relative-pressure scaling. Test temporal means, first and last quarter, width, peak, regional power and [joint hits](../SWEEPS.md) with equal weight by text or isolated exercise. Also compare all five or six median widths with both spoken examples. A successful placement should predict a broad rising Om (increasing four quarter means from the bottom to top thirds), including its fraction in Brow and the end in Crown. Report conditional last-third coverage separately, without presuming the actual onset of M. An observed Oṃ is not an instructed A–U–M. A poor result here cannot contradict a silent practice.

### More favorable limits

Grant extra freedom *only to bound what a family of explanations could accomplish*. Never propose an optimized weight as a physical measurement.

* Can **any** monotone frequency weighting put all five pre-clipping mean heights in order across the three sources? On the discrete channels any increasing weighting is a constant plus a nonnegative combination of upper-tail steps. Normalize its total increase to one. Search for a strictly positive minimum adjacent difference by linear programming. Even allow an arbitrary choice of sign in each source as a generous test. Compare with the acoustic A–M order, controls and held-out repetitions where possible.
* Consider any fixed nonnegative matrix mapping each spectral channel to powers at all possible locations, with arbitrary gains. One average profile qᵢ per class is the input. Write Kⱼᵢ for the gain from channel j into region i. For a positive vector λ, the smallest fraction of output in the intended region among classes is at most max over i,j of λᵢ qᵢⱼ / sum over k of λₖ qₖⱼ. To see why, add λ-weighted intended powers, then divide by the λ-weighted total powers. This quotient is a weighted average of the individual fractions. It is also a weighted average of the displayed channel ratios, allowing zeros for unused regions. Optimize a positive witness, but evaluate its bound directly. Cross-check feasibility with explicit matrices and an independent calculation. Average over time uniformly and with measured relative powers. Compare collapsed spectra with time-resolved profiles under common time-specific gains. Test the isolated material again allowing one example per class, checking every lower-five tuple. Try the same test on the uncompressed physical spectra as well as the auditory profiles. A favorable finding for a family is an existence result only. Phase-sensitive, nonlinear, syllable-adaptive and internally driven models can fall outside that family.

### Follow-up to the first channel bounds

After seeing 69.36% attainable on five mean raw profiles and limits near 25% on compressed auditory profiles, check the apparent exception. That comparison used 40 ms, −30 dB, 17 level-weighted frames and unrestricted gains. The exception is a reason to challenge resolution and transfer. It is not a rule for prediction. The following three tests are additional to the plan.

* Replace pooled class means by the requirement that **every recorded instance** reaches a majority under the same gain matrix. Also allow a unique unrestricted matrix for each edge rule and window and test all twelve together. Compare quasi-continuous input spectra at 10 Hz spacing with smoothing by the [symmetric rounded exponential filter, equations 4 and 9–11](https://joshreiss.github.io/documents/2013/Simpson%20Reiss-%20A%20Practical%20Step-by-Step%20Guide%20to%20the%20Time-Varying%20Loudness%20Model%20of%20Moore%20Glasberg%20and%20Baer.pdf#page=3). Dense filter centers remain spaced 10 Hz apart. For center c and input f in Hz use w = (1 + d) exp(−d), d = 4|f−c|/B, B = 24.7 (1 + .00437 c). Compare B, its half, quarter and double as stress tests. This uses a reference bandwidth and shape alone. No claim about loudness at a known sound pressure, direct vibration of the torso, or independent channels every 10 Hz. Keep the total power across the 17 sampled frames at each raw frequency before normalization.
* Check one gain matrix on held-out material. Fit each recording source's five pooled class profiles by the favorable optimization above, then hold the matrix fixed while changing sources. Use the approximated common-input case and give the physically finer spectrum its own within-reader sensitivity test. Test all six with either sibilant when present. As a control evaluate how well a different set of unrelated sounds can be separated. Perfect localization under an optimized transfer cannot by itself explain the original assignments.
* For the primary direct spectra also test whether a shared transfer can work over all **continuous** frequencies in the recorded passband despite the sample spacing. A spectral power within a Hann window is a trigonometric polynomial. Seek a positive dual witness on a refined grid and then bound variation between samples directly, retaining the same discrete time points. This diagnostic deliberately permits extreme frequency selectivity and is separate from ordinary broad auditory filters. Include limitations if no certificate is available.
