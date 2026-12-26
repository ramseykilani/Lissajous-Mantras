# Could any shared mix of the head sensors work?

The [closure tests](CLOSURE.md) compare two head sensors with the same throat reference, and the [surrogate](PROXY.md) made important sign errors. This check returns to measured, synchronous [VibraVox](https://doi.org/10.1016/j.specom.2025.103238) French speech. Earlier measurements from both partitions are already known. The test design below was written before computing the new feasible intervals. No part of this check calibrates an instrument for use. It asks what would be possible even if we let the observations choose an advantageous blend and linear scale.

## Target restrictions

For one person and phone let F and T be the separate utterance-centered, event-median forehead/throat and temple/throat log-power ratios. Work in dB. Define q(w) = T + w(F − T), with 0 ≤ w ≤ 1. Both coefficients must be nonnegative and the weight must be **identical across phones**. This gives the logarithm of a weighted geometric mean of two ratios. It is not an arithmetic sum of powers. Mixing after the two medians makes q linear in w. We do not assume that medians commute with mixing. People receive equal weight, with exactly the same participants supporting every comparison in a joint result.

Use a strict A < U < M as the common directional test. Also require L < V < J, and separately L < V < R < J < SH. Here J means the glide /j/ as in Yaṃ. The latter row adds French /ʁ/ and /ʃ/. French has no comparable /ɦ/ here. /v/ also differs from the approximate Sanskrit /ʋ/, and a French uvular R differs substantially from Sanskrit R. Keep missing sounds missing. These comparisons use distinct phone occurrences in ordinary speech. They cannot determine measurements for the complete syllables, success on seven locations or the sensation of an imagined sound.

* Check strict signs, the largest achievable smallest adjacent difference, and 0.5, 1 and 2 dB margins across every adjacent comparison. The margins illustrate numerical fragility. No perceptual threshold is assumed. Report individual feasibility, feasibility under one weight for all speakers and the speaker-mean case. In addition, intersect the original and independent speaker groups' intervals. An intersection is only a necessary condition if a shared blend is required.
* For the two seed sets, compare every permutation of the labels under the same search while preserving A < U < M. Also test /a i m/, /a u n/, /a u b/, /a u d/ and the non-target place sequences /ɡ d b/ and /k t p/. This is a specificity check. No p-value is implied.
* Leave the limits of Om unspecified in the primary result. As additional restrictions, ask whether an unknown increasing affine calibration can place L, V, R, J and SH in the corresponding Root, Sacral, Navel (solar plexus), Heart and Brow regions of Studio. Keep empty positions open. Separately add A in Root, U in Heart and M in either Brow or Crown. This is a stronger guide-specific test. Allow clipping of the outermost regions. Never equate calibrated dB with anatomical location.

## Data and robustness

Use only the already measured contacts from [SENSORS](SENSORS.md) and [REPLICATION](REPLICATION.md). At least three events per person per class are required. Use the original 80–1,000 Hz, 40 ms broadband ratios with the independent per-phone timing correction, and include the earlier pooled timing. Repeat with the lower and upper bands and with odd and even utterances separately. Utterance IDs and phone labels remain in the cache. Word identities do not. Different utterance halves can contain repeated words, so this is not a held-out-word test.

On validation data use the same-frequency, 5 dB and 3 dB screens defined in [CLOSURE](CLOSURE.md). The 5 dB version uses three examples per class per shared cell and the 3 dB sensitivity uses one, with the three-observation minimum per class overall. Activity is determined from the airborne headset only. Relative headset level is an imperfect sound-level control and cannot measure effort. Keep only frequencies or cell–frequency pairs supported by all classes within a person. Also test a less restrictive comparison matching the A/U/M and seed groups within their own respective cells, retaining the same people and w. Skip joint absolute positioning under this unequal support. Diagnose sparse support. Only aggregate results for groups of at least two people are interpreted. Use speaker resampling as a description of robustness to speaker composition. No new recordings are used.

## Exact bounds

Each required difference is a straight line in w. Requiring every line to be strictly above the chosen margin is an interval intersection. For a numerical check, the maximum of the lower envelope occurs at a domain endpoint or a pairwise line intersection. Do not treat a single tie as a strict order.

For the affine upper bound let h = b + s q, s > 0. A region [Lᵢ,Uᵢ) requires k + rLᵢ ≤ qᵢ < k + rUᵢ with r = 1/s > 0 and k = −b/s. Existence of k requires qᵢ − qⱼ > r(Lᵢ − Uⱼ) for every finite lower and upper bound. Divide according to the sign of the coefficient of r. Each upper bound for r must exceed all its lower bounds, including zero. When the coefficient vanishes we need the corresponding q difference to be positive. This produces another collection of linear constraints on w. The two outermost bands extend to infinity. Verify the elimination against a separate linear program, including the strict signs and mixture endpoints. Only feasibility and ranges matter. A favorable affine calculation already uses the intended regions and has no independent predictive interpretation.

**Additional robustness check after seeing the initial intervals.** Event medians and a linear mixture do not commute. Verify the primary broadband results when averaging the centered events within person and phone, and when taking the median *after* mixing the centered event values. The latter is a piecewise linear function of w. Between any two consecutive intersections of the individual event lines, the same one or two central events determine the median line. Combine breakpoints across people and phones, evaluate feasibility on each segment, and retain total feasible length and the best minimum difference. Check the pieces against direct event medians at 17 weights per person and phone. Sentence centering remains specific to each channel. This additional test concerns aggregation only.

**Additional placement check after the initial results.** No fixed A/U/M span is necessary. Enumerate all 84 nondecreasing triples of guide regions, including repeats, while still requiring strictly increasing A/U/M values. Skip every triple if the necessary signs already fail. Use the same seed regions as above. For the two cohorts compare feasible triples individually, then require identical triples and the same w, allowing different positive affine calibrations. Finally also require the same intercept and scale by applying all the bounds simultaneously. Compare both timings and the same available broadband, subband, utterance-half and event-mean conditions in the two cohorts. A shared region is allowed at two different positions along a rising continuous path.

## Results

**The broad A < U < M contrast survives every mixture of the two sites at the group mean in both cohorts. The seed prediction is much more sensitive.** The following results use the 40 ms broadband window and per-phone offsets. In the independent [PB2007 timing comparison](SENSORS.md), these offsets gave 90.5% of scored events inside the annotated phone, versus 83.3% with pooled offsets. This favors the former as a timing check, with residual uncertainty when applied to another dataset.

| Group and seeds | People | Feasible group w | Best minimum dB | People with any personal w | Feasible speaker resamples / 2,000 |
| --- | ---: | --- | ---: | ---: | ---: |
| Test L V J | 20 | [0, 0.2901) | +0.632 | 6 | 1,701 |
| Validation L V J | 18 | none | −1.035 | 4 | 92 |
| Test L V R J SH | 17 | none | −1.133 | 1 | 7 |
| Validation L V R J SH | 16 | none | −2.304 | 0 | 0 |

Every row also requires A < U < M. No single shared weight works for every person in any of these rows. The best gap is the largest possible value of the weakest adjacent contrast. Negative means even the most favorable weight retains a reversal. Resampling rechecks all weights each time and thus describes an optimistic upper bound. In validation the central 95% bootstrap range for this maximum is −2.24 to +0.15 dB for the three seeds and −3.56 to −0.98 dB for the five. A sample obstruction does not imply a population theorem.

A direct check uses the four differences on exactly the same people for all six phones.

| Difference in dB | Test forehead | Test temple | Validation forehead | Validation temple |
| --- | ---: | ---: | ---: | ---: |
| U − A | +1.52 | +4.45 | +2.73 | +3.57 |
| M − U | +3.86 | +1.98 | +4.55 | +2.29 |
| V − L | +2.31 | +0.41 | +3.53 | +1.18 |
| J − V | −2.60 | +1.06 | −4.63 | −1.04 |

The validation J − V contrast must be between −4.63 and −1.04 dB for every allowed w. The two individual channel 95% speaker-bootstrap intervals are [−5.69, −3.62] and [−2.24, +0.15] dB. For the extended test R − V is negative on both sites in both groups, even before considering the other inequalities. French /ʁ/ makes this a weak proxy for Sanskrit R.

### Sensitivity and specificity

* **Band and timing matter.** The 300–1,000 Hz band allows the simple signs in both groups for the same w in (0.5402, 0.7113), with at best +0.162 dB on the weakest comparison. The 80–300 Hz band fails. Using pooled timing across 80–1,000 Hz also allows the simple signs for both groups, in (0.4299, 0.6273) with at best +0.447 dB. Neither of the two validation utterance halves passes with broadband per-phone timing. The two test halves overlap only below 0.0555.
* **Mixing before taking the event median** preserves the broadband per-phone verdict. The simple test passes with a +0.672 dB best gap over 2,267 linear segments. Validation fails at −1.035 dB over 2,434 segments. Arithmetic averaging of the event dB values changes this result. Both cohorts can then pass in (0.0235, 0.0479) with a shared best gap of only +0.035 dB. The extended result fails under both alternate aggregations.
* **Frequency and radiated level matter.** Shared-frequency validation for all six phones gives n = 18 and a median 49.5 shared cells, with only (0.4513, 0.4658) meeting the signs and a best gap of +0.015 dB. Without centering it misses by 0.011 dB. With 5 dB level cells only eight people remain and the best gap is −0.831 dB. With 3 dB cells it is −1.000 dB for 17 people. U − A reverses at both sites in both level screens. Matching each block separately also fails in both level screens. No person has adequate shared 5 dB support across the extended eight phones. There is no estimate for that case. Conditioning on radiated level can remove real effects of how the voice is produced.
* **Success is easy for other phones.** With broadband per-phone timing, at least one weight can satisfy 3 of the 6 permutations of the three seeds in test and 2 of 6 in validation, retaining A < U < M. In validation /a i m/, /a u n/, /a u b/, /a u d/, /ɡ d b/ and /k t p/ each pass as isolated orders with best gaps of +3.57, +3.10, +3.29, +3.57, +0.72 and +1.89 dB respectively. These checks allow different weights. They illustrate how little an isolated rising order determines.
* Of 36 eligible aggregate comparisons across timing, group, band, utterance and matching choices, 23 admit the simple signs. None of 33 eligible extended comparisons succeeds. These counts overlap heavily in data and exclude the two extra aggregation checks. They are descriptive, with no independence assumption or multiplicity claim.

### Where could Om land?

The Studio region boundaries are 0.09, 0.25, 0.43, 0.62, 0.7875 and 0.9375. None of the 28 simple or 26 extended comparisons with common support and an affine check permits both the seed placements and A in Root, U in Heart and M in either Brow or Crown. In the primary six-phone summary even a nonlinear increasing calibration would preserve the wrong cross-order. L exceeds U by 2.39 and 1.91 dB on the two test channels and by 2.14 and 2.07 dB in validation. V likewise exceeds M on both sites in both groups. This observation only rules out placements requiring those opposite inequalities under this measurement.

Allowing **every rising Om placement** changes what we can say. The table counts feasible A/U/M triples out of 84 with the three seed regions enforced. Each triplet in the last two columns keeps the same Om regions and the same w across cohorts. Two different affine calibrations are permitted in the penultimate column. Repeated regions allow strictly rising dB within a band. Outer bands include values that would clip visually and could therefore lose motion, making this bound optimistic.

| Timing and summary | Test | Validation | Both groups, separate calibrations | Both groups, one calibration |
| --- | ---: | ---: | --- | --- |
| Per phone, broadband | 2 | 0 | none | none |
| Per phone, lower band | 5 | 0 | none | none |
| Per phone, upper band | 7 | 7 | none | none |
| Per phone, even utterances | 2 | 0 | none | none |
| Per phone, odd utterances | 1 | 0 | none | none |
| Per phone, event means | 2 | 1 | R R R | none |
| Pooled, broadband | 4 | 3 | R R S | none |
| Pooled, lower band | 5 | 6 | R R S or R R P | none |
| Pooled, upper band | 4 | 8 | none | none |
| Pooled, even utterances | 4 | 8 | none | none |
| Pooled, odd utterances | 3 | 3 | R R R or R R S | R R S |
| Pooled, event means | 3 | 3 | R R R or R R S | R R S |

Here R, S and P denote Root, Sacral and Navel (solar plexus). In the favorable upper band with per-phone offsets, each cohort separately admits A and U in Root and M in any region. The weights required by the cohorts cannot produce a common triple. The only shared-calibration successes use the pooled alignment with event means or just odd utterances. Neither yields a broad Om span. These are conditional placement possibilities when allowing a search over the target regions. They provide no independent evidence for choosing any of them.

**Conclusion.** A positive A/U/M contrast in ordinary speech is compatible with a wide range of sensor mixtures. It is a weak constraint on localization. In this family of two contact ratios, the full available seed order fails, and the favorable simpler contrasts do not reproduce a broad Om placement with the three seed regions across cohorts. This tests a model of summary measurements. It cannot establish how a continuous Sanskrit utterance moves, identify an abdominal source, or rule out other sensory mechanisms.

## Reproduce

Run `python blends.py` from this directory after the [sensor](SENSORS.md), [validation](REPLICATION.md) and [Studio export](../export.mjs) steps. The dependencies are NumPy, SciPy and the local analysis modules. The script writes only aggregate `blends.json` to the research cache through `scoring.dump`. The ordinary analysis checks all eligible cohort affine results and 192 synthetic cases against SciPy linear programming. It checks each promising shared-calibration result by the same independent method. The interval tolerance is 10⁻¹⁰ in w. The numerical controls use no chakra labels to compute the sensor measurements.
