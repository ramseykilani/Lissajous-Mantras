# Does subtracting the common syllable motion uncover smaller sweeps?

## Findings

**The controls predict a shared acoustic change. Removing it sometimes makes all five lower sweeps shorter than the recorded Oṃ. The remaining sound positions still overlap.** Across 3,584 correlated combinations of source, acoustic settings, method and amplitude weighting, none put all five lower syllables in their assigned regions. At most two of the five met the spectral criterion together. The full seven-position hypothesis therefore fails this test before any choice of Brow or Crown reading could rescue it.

Read the [analysis plan](#plan-26-december-2026-utc) for the sources, split and equations. No parameter of the spectral projection was chosen by how well it reproduced the intended order.

### How much variation does a common trajectory explain?

For each token subtract its temporal mean, sum squared distances across frequency components and average over the 17 frames. Average within each text and sound, then across texts, then across the five lower classes. Report the percentage reduction from subtracting the independently estimated trajectory, relative to the untreated average. A positive value means the recorded spectra became more stationary.

| Primary 40 ms analysis | Lower tokens / text groups¹ | Reduction in spectral variation | Wrong timing² | Reduction along A–M³ | Reduction for other consonants⁴ |
|---|---:|---:|---:|---:|---:|
| Pronunciation exercises | 29 / 29 | 37.6% | −53.2 to −35.7% | 61.7% | 32.7% |
| Scholar speech | 514 / 409 | 14.1% | −39.7 to −25.5% | 52.9% | 22.5% |
| Transfer to other speech | 92 / 24 | 4.9% | −51.1 to −29.3% | 55.8% | 16.4% |

1. The first line counts distinct clips from one speaker. The connected speech lines use unique normalized text groups across the five sounds. Several occurrences in one repeated text have only one text’s weight within a sound.
2. Range over the reversed and shifted timing controls. The correctly timed shared trajectory beat all three on all 192 isolated settings and all 16 settings in each speech partition. It beat zero subtraction on 192, 16 and 11 respectively. The wild recordings show the weakest transfer and include increases for Vaṃ and Raṃ even in the primary setting.
3. Variation of the scalar affine projection before clipping. The common template is learned in the original feature space. A large reduction in this coordinate need not mean the whole spectrum has become nearly stationary.
4. Leave the tested control consonant out of the template. All seven control classes were present in the exercises and scholar speech. Only taṃ, kaṃ, saṃ, naṃ and maṃ occurred under the same criteria in the other speech.

### A shorter excursion can still miss its region

| One reader, primary analysis | Original extent | Residual extent | Assigned power after subtraction |
|---|---:|---:|---:|
| Laṃ | 95.0% | 84.0% | 0.03% |
| Vaṃ | 90.3% | 58.3% | 1.4% |
| Raṃ | 89.2% | 49.9% | 19.9% |
| Yaṃ | 84.9% | 49.3% | 34.9% |
| Haṃ | 95.0% | 79.5% | 32.1% |
| Śaṃ at Brow | 90.7% | 95.0% | 6.2% |
| Ṣaṃ at Brow | 87.5% | 90.1% | 25.8% |

Extents are median ranges on the clipped axis as percentages of full scale. The same reader’s recorded Oṃ covers 52.5% on this ruler. Raṃ and Yaṃ shrink below it in the primary analysis. The power column uses the standard sinusoidal radius, whole-pass carrier and assigned Studio region. It is generated from the projection of a voice spectrum, in units of the Studio simulation. It does not measure the power of sound arriving at a bodily location.

* In **138/192** isolated settings all five extents shrank compared with themselves. In **32/192** all five fell below the measured Oṃ width, compared with 0/192 before subtraction. All seven unrelated controls beat the same width in **37/192**, compared with 6/192 before. These controls are a stricter count of syllables, each tested with its own consonant omitted from training.
* Subtracting the common C+aṃ motion even from Oṃ raises its apparent width to 60.6% in the primary comparison. Across all 192 settings, five lower widths beat this alternate Oṃ in 10, all seven control widths in 14. The controls are compared to the same Oṃ template trained on the complete control set. These counts share one Oṃ clip.
* Across the scholar and wild speech settings, all five widths shrank relative to their own baselines in 16/16 and 1/16. A group can have lower average squared variation while some observations still approach the ends of the ruler.
* Orthogonal removal of four dominant directions in the time course leaves a median of 40%, 33% and 32% of the original A–M distance in isolated, scholar and other speech. Orthogonal projection always reduces or preserves squared distance. Rescaling by a shorter A–M reference can amplify the residual. In the primary scholar analysis U goes from 0.985 to 1.343 along a ruler with A at 0 and M at 1. This compares reference geometry. It is not a test on independently held-out U tokens.
* The 192 isolated combinations are 12 window and edge settings × 2 feature spaces × 2 A readings × 2 M definitions × 2 scales. Each connected subset uses 2 centering rules × 2 feature spaces × 2 A readings × 2 scales. Each setting uses 8 methods and 2 amplitude treatments. No setting in any subset ordered all five means correctly, even after clipping, or placed a majority of power and every bin within 1% of maximum in each required region. Across all methods and amplitude settings at most 2, 0 and 1 lower probes respectively passed the latter test in the same condition. The untreated Oṃ comparison is kept separate from the stress test applying the same operation to every recording.

### A bound on any shared correction

For the affine projection q and a zero-mean time profile d, linearity gives

```
q(x(t) − d(t)) = q(x(t)) − dot(d(t), M − A) / ‖M − A‖².
```

The second term is a common translation at time t. It averages to zero over the 17 frames. Any shared offset preserves ordering within a fold and frame. Clipping can create ties and change means. The code verifies the two pre-clipping identities within each group receiving a common correction.

Go further and grant the correction an independent choice at **every frame and fold**, with access to the intended destinations. Define occupancy of a class as the fraction of its sampled frames in its assigned band, weighted equally per text within class. If every sound has occupancy above 50%, every nonnegative weighted average of those occupancies with weights summing to one must exceed 50%.

1. **Arbitrary shared shift.** Turn each target membership into an interval of allowable offsets on q. Count all overlaps at each endpoint, allowing both sides at ties and a tolerance of 10⁻¹⁰. For a fixed set of class weights, the largest weighted overlap yields an upper bound. The code checks the endpoint sweep against direct membership and uses a linear program to find more informative weights.
2. **Any nondecreasing remapping.** Sort recordings by q within the frame and fold. Correctly assigned targets must form a nondecreasing subsequence of that list. At an observation of class j, add its weight to the best score ending at any class ≤ j. The largest ending score is the maximum possible weight for that list, even permitting separate treatment of equal q values. Sum the maxima over the independent frames and folds.
3. Equal class weights bound mean occupancy. To bound the **least** occupied class more tightly, minimize the upper bound over class weights using a cutting-plane linear program. Recalculate the bound directly with the resulting weights. Any such weight vector provides a certificate even if the minimization were incomplete. This uses expected assignments to bound success only. No resulting weight, threshold or order is used to predict a motion.

| Primary data and projection | Five, shift only¹ | Five, any increasing map² | Five, any increasing map¹ | Add Śaṃ¹ | Add Ṣaṃ¹ | Add Kṣaṃ¹ |
|---|---:|---:|---:|---:|---:|---:|
| Isolated | 35.20% | 49.16% | 47.08% | 45.48% | 45.06% | — |
| Scholar | 22.44% | 34.63% | 33.43% | 30.85% | 30.46% | 30.08% |
| Other speech | 29.82% | 39.92% | 39.52% | — | — | — |

¹ Upper bound on the least occupied class, with any nondecreasing map for the six-class cases. ² Upper bound on the class mean. Values rounded upward. Dashes indicate no examples under these filters.

In the primary comparisons, no shared increasing recalibration could put a majority of each lower sound’s sampled frames in the corresponding region. This statement concerns frame occupancy. A temporal Fourier peak can still come from a minority of frames.

**Sensitivity checks added after the primary ceilings.** Across each connected subset's 16 settings and four rulers (the original A–M line and the three subspace removals), even the highest equal-weight upper bound was 39.25% and 46.83% respectively. Weighting frames by sin²(πt) to emphasize the middle gave ceilings no higher than 38.36% and 47.80%. This timing check omits the height-dependent part of area. In the isolated examples the uniform-time bound ranged from 37.7% to 60.1%, so some settings are inconclusive by this test. In the primary isolated setting the middle-weighted ceiling reached 53.1%. Among all 120 permutations of the lower order, including the tested one, 38, 79 and 106 orders respectively did at least as well under the primary equal-weight ceiling. These comparisons test sensitivity and uniqueness. They do not estimate a probability under a random tradition.

### Brow, Crown and reproducibility

The isolated reader has one Śaṃ, one Ṣaṃ and one Oṃ. The scholar sample has 27 Śaṃ, 26 Ṣaṃ and seven Kṣaṃ observations, the last seven from six texts. With the shared trajectory subtracted, no version of these sixth choices passed the joint test for the exercises or the spectral test for scholar speech. In the primary comparison, Brow receives 20.8%, 17.9% and 7.9% respectively of their simulated power in scholar speech. No separate Kṣaṃ example was available in the exercises. The unmodified isolated Oṃ had 9.1% of its simulated power at Brow and under 0.001% at Crown in the primary analysis. In 11/384 isolated analysis and amplitude settings the same raw example met the peak and power criterion at Crown. Extending the C+aṃ subtraction to Oṃ made that 61/384. These changes in response to preprocessing do not establish a location for Om.

Run `python contrast.py` from `research/physics` after preparing `studio.json`, the [lesson cache](lessons.py) and the [speech frames](speech_frames.py). The default run also checks against [isolated.py](isolated.py) and [speech_axis.py](speech_axis.py) when their results are available. All 448 baseline comparisons agreed on the five-class pass count. The isolated comparisons also check shorter counts and the primary assigned powers and extents. Other checks exercise a synthetic additive trajectory, orthogonal projection, the two invariants, and the finite order algorithm against enumeration in 72 small synthetic cases.

The output `contrast.json` stays in the research cache. Its `methods` field specifies array order. The `primary` keys point to detailed rows under `settings`, with occupancy bounds under `bound`. The `summary` covers all analyses, including the failures. The width comparison against an unmodified Oṃ is `passingFive`. Applying the same operation to Oṃ is `withCommonOm`. In connected speech both counts reduce to the spectral criterion because no isolated baseline was recorded there.

These syllables are spoken teaching examples and excerpts. A common pattern may partly reflect how active edges and nasal landmarks were detected. The same operations on non-probe consonants suggest shared acoustics without establishing a seed-specific mechanism. Repeated settings cannot substitute for new speakers, sustained practice trials or an independent measurement of bodily sensation.

## Plan, 26 December 2026 UTC

Written after the original [isolated](ISOLATED.md) and [connected](SPEECH_AXIS.md) tests, a look at available counts and the existing acoustic results, before calculating these contrasts. This is exploratory. The expected associations are already known. No guide, order of the probes or desired range enters prediction.

If a common change in the short vowel and nasal ending accounts for much of the observed motion, predicting that change from other consonants should reduce the variation within new recordings. If the remainder specifies location, it should also separate the seed syllables in the expected order, concentrate them in their regions and leave each with a smaller extent than Oṃ. The first prediction can succeed independently of the others.

[Adank et al.](https://doi.org/10.1121/1.1795335) compare extrinsic and intrinsic methods of vowel normalization. [Sjerps, Mitterer and McQueen](https://pmc.ncbi.nlm.nih.gov/articles/PMC3089724/) investigate how speech context constrains such adjustments. These motivate testing shared acoustic information. The following equations are our proposed signal processing experiment. Neither paper derives them or supplies a map of bodily location.

### Data split

* Use the de-duplicated [A. K. Aruna pronunciation exercises](https://upasanayoga.org/SG-Tutor.htm) under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), for noncommercial research. Keep all seven single-consonant probes, with Śaṃ and Ṣaṃ as alternatives for Brow. Set aside his one Oṃ as the measured width comparison, separate from the fixed Studio reference. Oṃ lacks the common C+aṃ sequence and receives no subtraction. Also apply the correction to Oṃ as a sensitivity check. Use taṃ, daṃ, kaṃ, gaṃ, saṃ, naṃ and maṃ as controls. Use the same procedure for each control with that consonant omitted from training. Never pool the second Oṃ reader with this speaker.
* Use [Su-śrotā](https://huggingface.co/datasets/prathoshap/sushrota-sanskrit-asr-data) from Prathosh A. P., IISc Bengaluru ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Use the same seven controls. Keep C+anusvāra as written, regardless of word position, with the nasal agreement condition and hidden onset of [speech_frames.py](speech_frames.py). Include Kṣaṃ separately where available. Omitted observations stay missing. Use five folds by normalized text hash for the scholars. Exclude all overlapping texts when transferring from scholars to the in-the-wild partition. References and controls come only from training folds. Frames use the [Vakyansh Sanskrit recognizer](https://huggingface.co/Harveenchadha/vakyansh-wav2vec2-sanskrit-sam-60) as a clock. These are speech fragments. No comparison to an isolated Oṃ within either partition is available.
* Use 17 frames, the existing feature and boundary rules, 40 ms Hann, −30 dB active edges for isolated examples, level-centered log Mel spectra, short A, initial or written M and no scaling as primary. Check 25/40/60 ms by all four isolated edge rules, short and long A, initial and ending M for isolated recordings, full and cepstral spectra, unscaled and reference-standardized features. Also check utterance-centered spectra in speech. Stay on the straight A–M projection, with U as a check. No target data train these references.
* Average repetitions within each text and sound, then weight texts equally within sound, then sounds equally for a shared template. Isolated clips stand in for distinct texts. Speakers cannot be treated as independent or reliably counted here.

### Candidate equations and controls

Let x(t) be a spectral vector. Estimate the raw common trajectory G(t) as the mean control trajectory. Subtract d(t) = G(t) − mean over time of G, leaving the static level unchanged. Compute the affine coordinate q(x) = dot(x − A, M − A) / ‖M − A‖². After subtraction, clip q to [0, 1] and map to [0.025, 0.975]. Compare the same untreated recording. Use reversed correction timing and ±4-frame cyclic shifts of the correction as mismatched controls. Never reverse the measured Oṃ or Studio movement.

As a clock-independent alternative learn the first 1, 2 or 4 right singular vectors of the 17-row d(t). Remove those directions orthogonally from both the references and events before measuring the affine coordinate. Record how much of the A–M vector survives. Removing energy along the ruler itself can make the inferred movement less stable. Controls receive the same operations as probes.

Measure out-of-sample reductions in mean squared motion relative to each recording’s own temporal mean, before clipping. Check raw spectral distance as well as the scalar coordinate. Evaluate target-independent widths, mean order and [Studio’s spectral test](../SWEEPS.md). Compute the spectrum for each recording before averaging power. Use both the standard radius and radius multiplied by relative pressure as before. A qualifying isolated prediction must have median extent smaller than the measured Oṃ. Also report spectral successes alone against full Studio extent, including in connected speech. Check both Brow alternatives and the cluster where available. Never award a Crown prediction to missing data. Report apparent resolution on control syllables independently of any chakra assignment.

### Challenge to the whole correction family

A common zero-mean translation of all recordings cannot change their unclipped temporal means under the same averaging rule. It also cannot change their simultaneous ordering under a shared affine projection. Verify both identities numerically. For the primary affine coordinates additionally allow an arbitrary shared shift at each sampled time in each held-out fold, even one selected after viewing the guide. Bound the maximum attainable fraction of frames in the intended regions for all five probes, and for each supported sixth. As a stronger relaxation also permit any increasing assignment to ordered bands at each sampled time in each held-out fold. Include a check on the finite optimization. This last calculation is a ceiling on frame occupancy alone. Fourier power and occupancy need separate tests.

The script writes aggregate results to the research cache, without speaker identifiers, recordings or any change to the app.
