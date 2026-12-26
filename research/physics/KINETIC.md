# Does the first consonant still predict vibration at the final M?

**The initial consonant predicted the first contact reading in both French groups. Little of the same contrast remained at M.** The estimate was near zero for the broad set of consonants. Among voiced initials alone, the data are too sparse to conclude the same. Nothing here measures lower-body sensations or mental practice.

Take two spoken sequences with a common vowel and a common /m/. For each opening consonant, predict its usual forehead-to-throat vibration ratio using **different speakers and other vowel contexts**. If one consonant has a higher ratio at the start, does that difference remain through the vowel and into /m/ for people saying both sequences? That's the prediction tested here. It would follow if the proposed local sweep were encoded as a sustained additive difference in this particular physical channel. A person could still feel distinct sensations after a convergence in the measured ratio.

[Data and attribution](REPRODUCE.md#sources-attribution-and-limits) · [Computation](kinetic.py) · [Methods](#plan-recorded-26-december-2026-before-calculating-these-contrasts)

## Results

### What survives at matched endings

Read the slopes below as changes in the observed forehead-to-throat ratio, in dB for a 1 dB difference in the external consonant estimate. A persistent additive pattern would produce three equal slopes. The first table uses the 2.5th and 97.5th percentiles of 5,000 resamples of both groups of speakers. The matched triples need different initials followed by **the same** vowel and /m/ within each person.

| Predicted group | People | Eligible → matched triples | Initial | Vowel | M | M divided by initial |
|---|---:|---:|---:|---:|---:|---:|
| Test | 20 | 227 → 152 | 1.098 [0.700, 1.527] | −0.135 [−0.301, 0.034] | −0.012 [−0.233, 0.237] | −1.13% [−28.12, 18.19] |
| Validation | 17 | 308 → 225 | 1.290 [0.958, 1.632] | 0.341 [0.166, 0.549] | 0.081 [−0.027, 0.207] | 6.25% [−2.05, 17.28] |

A negative ratio indicates a reversed association. Both M retention intervals contain zero. Both groups argue against retaining **even half** of the original measured contrast. The intervals for M minus half the initial slope were [−0.773, −0.344] and [−0.775, −0.352]. Dropping one prediction speaker at a time left those differences below −0.50 in both samples. In the shuffled comparison the middle 95% of initial slopes extended no higher than 0.531 and 0.435. Both observed M slopes fell inside their shuffled ranges.

A changed sign at the vowel between groups makes the **rate** of decline uncertain. Both analyses select particular windows from ordinary French speech. The per-phone window can be early or late relative to the actual gesture. The [timing comparison](SENSORS.md) used a separate French dataset. It does not give an exact timestamp for these samples. Using the test group's conservative adjacency screen on validation kept 240 of 308 eligible triples and none with nonconsecutive original indices. After matching, the slopes for those 154 tokens were 1.286, 0.333 and 0.038.

### Why the caveat about voiced consonants matters

These are the same estimated slopes in initial, vowel, ending order. Intervals in the next four bullet points are conditional on fixed external predictors.

| Control | Matched test / validation | Test | Validation |
|---|---:|---:|---:|
| Only C–A–M | 29 / 50 | 1.249, −0.076, −0.078 | 1.170, 0.161, −0.016 |
| Only voiced initials before V–M | 82 / 109 | 0.222, −0.241, 0.020 | 1.935, 1.194, 0.443 |
| Only /l v ʁ j/ before V–M | 19 / 31 | 0.744, 0.138, 0.470 | 1.482, 1.615, 0.274 |
| Also match symbol **after** M | 46 / 86 | 1.303, 0.018, 0.291 | 1.402, 0.106, −0.112 |
| Temple/throat instead | 152 / 225 | 1.196, −0.103, −0.047 | 1.202, 0.137, 0.070 |
| Forehead minus temple | 152 / 225 | 0.981, 0.003, 0.043 | 1.336, 0.055, 0.061 |
| Headset spectrum | 152 / 225 | 1.021, 0.137, 0.018 | 0.922, 0.057, −0.059 |
| Other endings included, still matched | 2,660 / 4,210 | 1.169, 0.021, −0.010 | 1.224, 0.078, −0.059 |
| Voiced initials, all endings | 1,242 / 2,211 | 0.687, −0.029, −0.297 | 1.703, 0.205, −0.176 |
| /l v ʁ j/, all endings | 409 / 792 | 0.699, −0.021, 0.071 | 2.121, 0.290, −0.060 |

* Broadband forehead/throat readings for [voiceless sounds](CLOSURE.md) can be strongly influenced by a quiet throat pickup. Restricting the comparison to voiced initials before V–M leaves **uncertain initial transfer** in test [−0.276, 0.785]. Both voiced-only groups allow retention of half at M. On /l v ʁ j/ alone, only 7 and 9 people supply any matched triples and neither initial slope is well determined. The stronger evidence in the broader groups cannot stand in for these missing comparisons. French also lacks the sampled equivalent of /ɦ/ and has different realizations of several other initials.
* On the A vowel alone the M retention intervals are [−18.7%, 24.1%] and [−20.1%, 13.4%]. With all endings and voiced initials both groups show a lower projection by the last consonant. The latter group includes other words and sounds, so the result tests a more general persistence claim.
* Matching the next symbol illustrates sensitivity to surrounding speech. In the 300–1,000 Hz band alone the validation M slope is positive, 0.204 [0.078, 0.346], with a much larger initial slope of 1.331. In test the same ending estimate is 0.044 [−0.209, 0.319]. A small residual may depend on the particular contrasts observed.
* Subtracting the initial from M within each triple **before** taking the median, which cancels sentence centering, gave −1.085 [−1.384, −0.777] and −1.196 [−1.447, −0.955]. That difference persisted without relying on absolute levels in different sentences.

### Could the ending encode something different?

A second comparison needs no prediction from the initial. It looks for repeatable differences between the same two consonants before the same vowel and ending in **both** groups. The values are cross-products of differences in dB². If the groups share the same underlying contrasts they estimate their squared size. A negative estimate is possible with noise or a reversal. The airborne row sums over 40 components so its numerical scale is different.

| Channel and context | Shared comparison types | Initial | Vowel | Ending |
|---|---:|---:|---:|---:|
| Forehead/throat, M | 45 | 49.09 [13.24, 104.84] | 2.83 [−3.51, 7.66] | 0.91 [−3.32, 5.66] |
| Temple/throat, M | 45 | 168.13 [81.17, 292.37] | 2.53 [−3.62, 9.73] | −0.39 [−4.18, 2.77] |
| Headset spectrum, M | 45 | 3,224 [2,209, 4,575] | 484 [124, 820] | 43 [−181, 268] |
| Forehead/throat, voiced initials, M | 20 | −1.09 [−12.61, 12.61] | 0.32 [−9.06, 8.12] | 0.55 [−5.42, 8.52] |
| Forehead/throat, all endings | 937 | 42.16 [32.38, 54.24] | 0.79 [−0.66, 2.54] | 0.41 [−4.71, 6.61] |

For the first row 17 and 16 people contributed. The estimated M product minus a quarter of the initial one was −11.36 [−25.03, −1.79]. Weighting by the number of cross-group person pairs gave −23.76 [−35.50, −9.13]. Restricting to types with at least two people per group left ten comparisons and gave −17.98 [−37.43, −3.39]. The voiced-only estimate was +0.83 [−6.40, 9.88], with poor evidence for a repeatable **initial** difference. Requiring an identical symbol after M left nine types and a very wide interval. In that check three of 5,000 resamples had no supported comparison and were omitted. All other runs used every draw. Only three common types used /l v ʁ j/ alone. No test here establishes that a small difference could never persist for particular spoken or imagined syllables.

### The shape between anchors is still unknown

In the test group only, shift the pooled clock by −20, 0 or +20 ms for both the vowel and M. First subtract M from the vowel per triple, then regress that difference on the external initial pattern. At 40 ms window length its slope fell **0.702 → 0.293 → 0.182**. The paired early minus late difference was +0.520 [0.108, 0.907]. The corresponding estimates were +0.480 [−0.007, 0.899] at 20 ms and +0.596 [0.211, 0.989] at 60 ms. At 40 ms they were +0.650 [0.442, 0.851] across all endings and −0.150 [−1.181, 0.597] on voiced initials before M. This comparison uses a fixed pooled predictor throughout. Absolute slopes need not agree with the primary, separately timed one.

An early window may still overlap the initial consonant. The measurements can detect a change without identifying whether it arose gradually, abruptly or from a mixture of differently timed events. For a concrete counterexample, [the code](kinetic.py) sets three event times 160 ms apart, uses the actual offset choices for /l a m/ and covers every retained window through 60 ms. A latent signal changing 1 → 0.3 → 0 by two smooth half-cosines over 60–100 and 220–260 ms agrees inside **all** of those windows with sudden steps at 80 and 240 ms. Their maximum difference is 0.35 outside. This example shows a limitation of the sampling design. It supplies no estimate of the actual gaps or observed waveform. A test of smoothness in people needs measurements throughout the transitions, exact timing and a separate account of sensation.

## Plan recorded 26 December 2026 before calculating these contrasts

The [local motion](../README.md) assigns a persistent interval to a syllable. In [earlier contact measurements](SENSORS.md) French phone classes and consecutive **pairs** showed changing relative vibration. Does any signature of the first consonant survive a common vowel **and** a common closing gesture? Measure within actual three-phone runs. The expected ordering, earlier aggregate measurements, pair results and the available triple counts are already known. This is an exploratory test of persistence in observable channels. It makes no assumption linking an accelerometer to a feeling in the body.

### Sampling

* Use only the twelve previously extracted clean French [VibraVox](https://huggingface.co/datasets/Cnam-LMSSC/vibravox) shards, credited and versioned in [REPRODUCE](REPRODUCE.md). Use the [test](contacts.py) and [validation](replication.py) speakers separately. Look for consecutive C–V–M in the existing accepted estimates, with V one oral vowel and C any consonant in the earlier [pair analysis](pairs.py). The M means /m/ and can be followed by another sound. An entire French word can differ from this substring. Exclude written word boundaries inside the triple. Do not equate these short contexts with sustained Sanskrit. There were no adjacent /au/ among accepted A events according to their next labels. They cannot measure an A–U–M recitation.
* In validation require consecutive original symbol indices, both neighboring labels to agree, and one utterance. In test the original indices were discarded. Require each of the two pairs to have both reciprocal labels, neighboring accepted rows, and exactly one candidate for each side in that utterance. This last test can miss a repeated occurrence with rejected phones and cannot certify physical timing. Check both selection rules on validation where indices are known.
* Compare **different initial consonants** only at the same vowel and last consonant in the same person. Retain at least two distinct initials. The feasibility screen found 227 and 308 triples ending /m/ across all vowel contexts, including 36 and 55 with /a/. Counts fall after matching. Directly pooling rare C–A–M or treating missing combinations as zero would create unsupported estimates.

### A transfer test across speakers

At each of three anchors measure the utterance-centered 80–1,000 Hz **forehead/throat log power ratio** in dB, using 40 ms Hann windows and the separately estimated phone offsets in [SENSORS](SENSORS.md). The [dataset description](https://huggingface.co/datasets/Cnam-LMSSC/vibravox#data--sensor-mapping) distinguishes the forehead accelerometer, temple pickup, throat microphone and airborne headset. A quiet denominator can drive a ratio upward. None yields height along a seated body.

1. In the **other speaker group**, for every consonant c take its typical onset reading x(c) across occurrences excluding those immediately followed by the vowel being predicted. Use all accepted c labels after this exclusion, including consonants outside a syllable onset. Take the componentwise median within person (at least three observations), then average people (at least three). Thus nothing in the prediction is tuned to the held-out c–vowel continuation or chosen using a target location.
2. Within an eligible person and matched context take the componentwise median of the observations y(c,j) of each initial for anchor j = initial, vowel or ending. Across the k initials subtract each variable's cell mean. Compute covariance Nⱼ = Σ x(c)·y(c,j)/(k−1) and variance D = Σ ‖x(c)‖²/(k−1) using these centered variables. Average all eligible cells equally per person, average people equally and divide to get Bⱼ = mean Nⱼ / mean D. For a scalar this is a within-context regression on an external predictor. For a vector it measures the projection along the external pattern. Report each group in turn. Their measurements also train one another, so their two estimates are dependent.
3. **First require transfer at the initial** (B₀ > 0). Compare each subsequent slope with B₀. A persistent additive signature predicts equality. A simple fade predicts a smaller slope. Use B₂ − B₀/2 to ask whether even half survives, a stated sensitivity threshold with no assumed perceptual meaning. Check B₂ against zero separately. Report ratios only when the initial is sufficiently supported. A different feature emerging at closure can evade this test.
4. Show descriptive 95% intervals from 5,000 speaker resamples conditional on the reference means. Also resample the reference people for the primary setting. Verify sign sensitivity by omitting each prediction speaker. Compare within-cell permutations of the initials as a diagnostic of chance agreement. Cells can be related across speakers by their prompts. Treat the results as exploratory sensitivity to participants, without multiplicity-adjusted or causal inference. No reporting for fewer than three contributing people.

### Controls planned with the counts known

* **Specificity.** Run the same comparison for /a/ alone, for all measured vowel–consonant continuations and for endings /n/, /l/ and /ʁ/. Keep every final sound as a separate matching key. Repeat with one extra preceding or following label matched. Examine voiced initial classes only and the incomplete French analogues /l v ʁ j/. The latter cannot represent all five intended Sanskrit onsets and do not include /ɦ/. Sparse support and potentially weak initial contrast are part of the result.
* **Measurements.** Repeat with temple/throat, forehead minus temple, lower (80–300 Hz) and upper (300–1,000 Hz) bands, pooled timing and a 40-dimension [headset log-mel spectrum](acoustic.py) as an airborne check. The two input groups have the same two common timing conditions. A within-triple subtraction at a given timing cancels the utterance centering constant for each component. Absolute comparisons across utterances remain sensitive to that centering.
* **Timing.** In test, shift the common pooled event centers by −20, 0 and +20 ms, keeping the external predictor unchanged. Check 20 and 60 ms windows as well. These overlapping windows cover only part of speech. Their utterance medians were recomputed per setting. The extraction retained phone order but discarded actual separation in time. A decline from the initial to the vowel or M alone cannot distinguish continuous from sudden change. Check this nonidentifiability using a constructive example with known sampling.
* **Implementation controls.** Check simulated constant carry, attenuation, reversal and disappearance with arbitrary context offsets. Verify the covariance by direct pair differences. Inspect the number of matched groups, speakers and retained triples for every analysis. Data, private identifiers and per-item features remain outside the project. The only new output is the aggregate `kinetic.json` in the external cache. Run `python kinetic.py` from this directory after [the cached input preparation](REPRODUCE.md).

### Follow-up after inspecting the projections

The primary forehead/throat signature was small at M. The secondary voiced-only runs had wide intervals and weak initial transfer in the first group. There are at least two ways to miss a real effect. A vowel or ending could carry an onset-dependent feature in **another direction**. The typical onset learned on other vowels could also be the wrong predictor. This follow-up tests the same exact pair of initials at the same vowel and ending in both groups, then measures **repeatability at each anchor**, with no template from the initial required. There are 45 common comparison types ending /m/ across all vowels, including 20 for voiced initials alone and only three for /l v ʁ j/. The following decisions preceded calculating those cross-products.

* Define a type as (unordered pair of distinct initials, vowel, last consonant). In each person contributing both initials, subtract their two median feature values in a fixed order. For each type and anchor j compute the mean difference Δⱼ in each group. Average the dot product Gⱼⱼ = mean(Δⱼ,test · Δⱼ,validation) across common types with equal weight. If the same population contrast holds in both independent groups, the expected product estimates its squared size. A negative sample product can occur. Also calculate G₀₂ by averaging the two cross-anchor products, to detect whether a reproducible difference has the original orientation. A projection can cancel even for a reproducible, changed pattern.
* Inspect G₂₂, G₀₂ and G₂₂ − G₀₀/4. The last expression would be zero if every final contrast had half the initial magnitude in both groups. Check the reference case of a sustained new final contrast unrelated to the initial in a synthetic two-channel control. Contrast comparisons with at least two people per group per type, and those sharing the next phoneme after the third. Sparse strata are descriptive. Use the same onset classes, the two head/throat channels, their difference and the airborne spectrum. Check all endings pooled with matching within each ending. Also repeat the original broader prediction in the voiced and approximate French subsets with all endings to improve coverage.
* For uncertainty hold the type list and original pair denominators fixed. Write each product as the average over cross-group speaker pairs available for that type. Resample speakers with replacement within each group independently 5,000 times, multiply each pair term by the two speakers' multiplicities and renormalize by total weight. This allows the prevalence of the fixed types to vary with who is sampled. Require three distinct contributing people per group for summaries. Compare deleting one contributor at a time. Show a second weighting giving each observed cross-group pair comparison equal weight, increasing influence from common types. Results are conditional on the selected contexts. Even an undiminished final difference could come from surrounding speech or vocabulary shared between groups.

### Check of timing and centering after inspecting the offsets

The first test suggested a bigger signature in earlier vowel windows. The primary slopes use separate medians at each anchor. A difference of medians might depend on which utterance supplies the median. For the following check subtract anchors **before** taking medians. Within any one power band and timing this cancels the sentence’s centering term exactly for each token. Apply the same estimator to V − C, M − C and V − M. For the timing check use V − M at the three shifted windows in each triple and test early minus middle, middle minus late and early minus late as paired differences of slopes. Use the original pooled predictor across shifts. Check all three window sizes, all endings and voiced initials in the 40 ms version. These are differences between anchor windows, with each shift applied to both anchors. They cannot isolate the movement of V alone.
