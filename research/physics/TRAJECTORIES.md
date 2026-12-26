# Is there a rise *inside* one transition?

Exploratory follow-up planned on 26 December 2026 after the [phone-level contrasts](CLOSURE.md) and adjacent endpoint checks in [pairs.py](pairs.py) and [replica_stats.py](replica_stats.py). Those results and the [independent timing corrections](SENSORS.md) were known. No six-position contact trajectories or control draws were inspected before this design.

## Test

Use the same [clean French speech](https://huggingface.co/datasets/Cnam-LMSSC/vibravox) and [measurement system](https://doi.org/10.1016/j.specom.2025.103238). A rise in speaker-average forehead/throat log-power ratio F across separately sampled /a u m/ need not imply a rise inside any utterance. Look first for contiguous /aum/ among accepted events, then for /au/, /um/, /om/ and /am/. The main test uses /am/ because previous work found sufficient pairs and a mean rise in this sample. French /ma/ is a time-order control. Compare /im/, /an/, /ab/, /ad/, /ap/, /ak/ and other available transitions. These are speech sounds. A French /am/ lacks the U, the duration and the deliberate performance of AUM. The microphones measure neither felt height nor the extent of a seven-region sweep.

* Use unique reciprocal neighboring pairs within an utterance in the initial split as in [pairs.py](pairs.py). Exact original symbol indices are available in the second split. No sequence may skip an unrecognized intervening symbol if its absence can be detected. Check the reciprocal rule against the exact rule where both are available.
* Uncenter the initial cached ratios up to one additive constant per utterance, window, frequency band and head sensor. If a phone's independent timing correction equals the pooled shift plus a known offset, both columns sample **the same physical window** for that phone. Their observed difference gives the difference of the removed medians. Match the early, pooled and late columns to the phone-specific one via offsets −20, 0 and +20 ms. Require all three links and check redundant links numerically. No reconstruction from expected changes in F.
* The speech model places consecutive emissions at least 20 ms apart in multiples of 20 ms. Detect exact 20 or 40 ms gaps from duplicate sensor windows across the two events after undoing the shifts. Exclude both from the main six-window test. At gaps ≥60 ms, six 20 ms windows at each pooled center and ±20 ms have disjoint support. Keep the unknown central gap unknown. Repeat at 40 and 60 ms, recognizing that smoothing and overlap can make a path look more continuous. Keep F in 80–1,000 Hz primary. Also test temple/throat T, forehead/temple F − T and the two sub-bands in [contacts.py](contacts.py).
* Measure the net change, signs of individual steps, fraction strictly increasing across the inner four points and across all six, and signed net change divided by total absolute change. A strictly rising path gives +1 for the last measure. Test for positive steps near **both** inner shoulders (first center to +20 ms, second −20 ms to center). Compare with independently sampled same-speaker, same-phone controls in other sentences, excluding the tested immediate neighbor. Preserve each actual pair's center difference while replacing the two local slopes. This asks whether adjacency adds anything beyond a jump between two distinct phone levels. Use medians per speaker for dB differences, means per speaker for rates, then equal speaker weights with 5,000 speaker bootstrap draws. Use exact control probabilities where possible. These are descriptive intervals conditional on the sampled speech.
* The disjoint validation speakers have a different cache. For /am/ there are measurements at A, A +20 ms, M −35 ms and M relative to the pooled centers. Do **not** assume the two middle samples are correctly ordered since individual gaps are unavailable. Test positive changes on each of the two known flanks and the pooled endpoint separately and together. The other phone-specific shifts follow [timing.py](timing.py). Check the same statistics and order ambiguity on the initial data. In validation also use uncentered spectral ratios at the exact same supported frequencies in all four windows. Require headset levels within 35 dB of the sentence peak and bins within 20 dB of the window peak as in [REPLICATION](REPLICATION.md). Repeat at 10 and 30 dB and with a maximum within-pair headset level range of 5 dB. These controls reduce sensitivity to changes in common level or frequency weighting. They cannot isolate individual sources or correct for all sensor responses.
* Calibrate timing limitations separately on available annotated [PB2007 connected speech](https://doi.org/10.5281/zenodo.6390598) using the same held-out half as [timing.py](timing.py). Count how often windows lie inside the intended phone. Do not assume these error rates transfer unchanged. Test the uncentering and gap detector on synthetic data with randomized nuisance gains and missing links.

No label is used to select a body destination. No sensor ratio has an absolute body scale. The study can distinguish a difference in levels from a time-ordered change at these windows, subject to noise and sampling. It cannot demonstrate a continuous physical trajectory between samples.

## Timing controls added after seeing the first comparison

All 79 linked /ma/ pairs in the initial sample had inferred pooled gaps of 20 or 40 ms, compared with 0/53 linked /am/. The 20 ms exterior windows can fall outside the intended phones. The first strict comparison therefore needs a sensitivity check before interpretation.

1. Compare **the same four windows** on A and M in both orders. Use A at pooled time and +20 ms and M at −20 ms and pooled time. The /ma/ observations now have disjoint 20 ms supports, including for a 20 ms gap. For both /am/ and /ma/ compare A's signed +20 minus pooled change and M's signed pooled minus −20 change. Report within-participant differences in these slopes between the two orders. Compare the shared M(−20) minus A(+20) differences. Repeat at 40 and 60 ms. Check the nominal flank test on /ma/ too. Reordering a *phone pair* allows a timing control. Om retains its established direction.
2. On the evaluation half of PB2007, retain immediately adjacent, accepted labels with inferred gaps ≥60 ms. Simulate a noise-free smooth rise between annotated phone midpoints with constant values outside and compare against a single step at the label boundary. Use equal-amplitude nonnegative 20 ms Hann-squared weights on the synthetic scalar values. Require both end times to be valid. Measure how much of either rise falls across the unsampled middle and how many trajectories would pass the same strict sign tests. Use /am/ and two oral bilabial controls with /a/. Include a broader all-eligible comparison of the time sampler. This is a sampling check, separate from a simulated microphone.
3. Use the same held-out timings and actual PB2007 electromagnetic articulography (EMA). Measure the Euclidean distance between upper and lower lip sensors in the x–z plane, negating it for closure. Use linear interpolation of the 100 Hz samples and the same window weights. Report net and central changes in units of each pair’s annotated midpoint-to-midpoint change. Keep cases with increasing, decreasing and absent closure in the sign counts. Report the ratio of summed changes only for the bilabial pairs. This estimates timing in one person's articulation. It does not fill gaps in other people's sensor data.

## Dense lip check added after the sampling audit

The six observation times missed much of a simulated progression between midpoint labels. As a separate, denser comparison, use the actual 100 Hz lip coordinates throughout each contiguous bilabial transition in held-out connected PB2007, including pairs missed by the headset recognizer. Separately inspect symmetric isolated vowel–consonant–vowel items, using /a/, /u/, /o/ and /m b p/. The main comparison remains /am/. Measure the Euclidean distance between the markers. Predict the intermediate levels from the measured endpoint levels, with no fit to the interior.

Compare a step at the annotated boundary, a linear ramp and a half cosine over the midpoint interval. Repeat with the same 10 ms grid and an abrupt change allowed at the most favorable interior time to challenge the smooth candidate. Use the RMS error across interior samples, divided by absolute endpoint change. Report median over examples and counts of successes and direction reversals. Check sensitivity to a common shift of −10 or +10 ms in the two anchors and the boundary. A closure followed by a partial release, imprecise boundaries, or little midpoint movement could yield large errors. A shape advantage for /am/ shared by /ab/ and /ap/ would support a generic lip gesture, with no special information about the route to a nasal sound.

## What the sensors show

**The contact ratio changes between phones. The available measurements leave most of the trajectory unresolved.** In validation 61 of 63 /am/ pairs had higher F at the M pooled center than at A. Two distinct profiles, a continuous movement and an abrupt change, can both yield such a result. The timing control below shows why. No accepted /aum/ triple or /au/ pair was recovered in either split. The initial sample had one /um/ and validation had two. These data cannot establish how U joins A to M.

### Check the reconstruction

At a coincident window, the measured ratio in a column is the common raw value minus the column's sentence median. Subtract that column from the phone-specific one to get the needed correction. Apply the median of all available corrections for the column. This restores the same additive reference without inferring an absolute gain. Exact links included /a/ at +20 ms, /ʁ/ at 0 and /n/ at −20 ms. The procedure linked 571/615 initial sentences and 622/633 validation sentences. In 7,787 and 2,517 redundant comparisons respectively, corrections to the first link differed by less than 0.000004 dB. The validation broadband features require only the 0 ms link. The validation frequency-specific ratios already have a common reference.

Across validation utterances all 13,863 pairs retained by the conservative rule also had adjacent original indices, out of 16,637 exact pairs. This checks one possible source of selection error. Unlinked sentences, missed events, systematic timing error and true differences in articulation remain. Synthetic tests recovered all 2,016 gap classes and correctly excluded 32 missing-link cases. An additional 99 gaps passed after the original window, FFT, power-ratio and centering calculations. A separate direct calculation with one link per offset instead of the median recovered the same 53 initial /am/ pairs and all primary sign counts.

### Transition shape

Of 54 candidate /am/ pairs, 53 could be placed on a common reference across the six windows. In the 20 ms check, the five consecutive changes in F averaged −2.17, −0.32, **+5.27**, −0.31 and −2.29 dB. The central increase, from the A +20 ms to the M −20 ms sample, had a 95% speaker interval of [3.33, 7.04] dB. The outermost difference was −0.23 [−2.09, 1.65] dB. These are separate means of within-person medians, so the increments need not sum to the reported difference. From the first to last window, 23/53 rose. Only 4/53 rose strictly across the inner four points and 0/53 across all six. With 40 and 60 ms smoothing the inner counts were 6 and 5, still with no complete strict rise. Restricting to at least two coincident-window links per offset gave 4/50 and 0/50 at 20 ms. Among 27 related combinations of sensor contrast, band and duration, the largest full count was 1/53.

The mean across people of the inner-four success rate was 12.9%. Keeping the actual center difference and resampling the two shoulders independently from other contexts of the same phones gave 8.3%. The paired difference of 4.6 percentage points had a 95% speaker interval from −5.3 to +17.3 points. The /am/ data give little evidence of both neighboring slopes being unusual after accounting for the difference in center levels.

Time-order controls need care. Among 79 usable /ma/ pairs, 63 had a pooled center gap of exactly 20 ms and 16 of 40 ms. All 53 /am/ gaps were at least 60 ms. Using the same four windows on the two phones regardless of order, 31/79 /ma/ fell strictly across the four points. M(−20) minus A(+20) was +5.56 dB in /ma/ and +5.27 dB in /am/, with a paired /am/ minus /ma/ difference of −0.28 [−2.09, 1.45] dB across 20 speakers. The mean A slope was 0.41 dB greater in /am/ [−1.04, 1.77] and the M slope was 0.15 dB greater [−0.30, 0.65]. With overlapping windows the A slope difference was more positive, +1.11 [0.10, 2.11] dB at 40 ms and +1.27 [0.37, 2.26] at 60 ms. A higher level at M than A in both orders does not determine a motion law.

### Independent speakers

The table uses 40 ms windows and the independently calibrated shifts. A local rise requires both `A(0) < A(+20)` and `M(−35) < M(0)`. The last column also requires `M(0) > A(0)`. The count treats each eligible token once. dB values use equal speaker weights. The two nearby observations on each phone overlap. The test leaves the cross-phone order of the two interior samples open.

| /am/ condition | Speakers | A change, dB | M change, dB | M(0) − A(0), dB | All three signs |
| --- | ---: | ---: | ---: | ---: | ---: |
| Initial broadband | 20 | +0.25 | −0.21 | +5.06 | 7/53 |
| Validation broadband | 17 | −0.45 | −0.39 | +7.39 | 7/63 |
| Validation common frequencies, 20 dB | 17 | −0.11 | −0.10 | +6.66 | 9/63 |
| Common frequencies, 10 dB | 16 | −0.33 | −0.03 | +6.19 | 7/46 |
| Common frequencies, 30 dB | 17 | −0.70 | +0.05 | +3.58 | 8/63 |
| Common frequencies, 20 dB and levels within 5 dB | 5 | −0.38 | −0.49 | +3.20 | 1/8 |

The validation center difference had an interval of [5.89, 8.96] dB broadband, [3.83, 9.72] at common frequencies and [−3.04, 8.50] after also restricting level. The last comparison has little coverage. Nominal common-frequency support ranged from 2 to 27 bins with median 12. Adjacent bins are correlated. The 5 dB filter uses the recovered difference between the two headset normalization constants.

The sign test also passed for 9/52 validation /ab/, 8/30 /ad/ and 10/65 /an/ pairs broadband. Their center changes were +8.95, +5.41 and +4.93 dB. For French /om/, 35/41 had positive endpoint changes and only 8/41 had all three positive signs. The center change was +3.69 [2.48, 4.95] dB. French /om/ is a separate speech comparison. These accepted events contain no verified example of the intended Om practice.

## What the timing can hide

The repeated-measures problem is visible even in an ideal noiseless test. With 20 ms windows at each pooled center and ±20 ms, any center separation D > 60 ms leaves a completely unsampled interval from 30 ms after the first center to 30 ms before the second. A step at its center and a continuous half cosine traversing that interval give identical six samples if both are constant outside the interval. No estimator of those six readings alone can distinguish them. The location and width of a real transition need measurement.

On [PB2007](https://doi.org/10.5281/zenodo.6390598) the timing audit reproduced the original 673/808 pooled and 731/808 phone-specific centers inside annotations. Only 20/84 /a/ and 5/35 /m/ had all three full 20 ms windows within the intended label. The earliest A window was fully inside 24/84 times and the latest M window 5/35 times. All five /am/ gaps were 80–120 ms, while all 10 /ma/ gaps were 20–40 ms. The following comparisons use the observed times rather than assuming evenly spaced points.

| Known input at the held-out sampling times | Strict rise over six | Strict rise over inner four | Mean change across the inner gap |
| --- | ---: | ---: | ---: |
| Smooth half cosine, all eligible adjacent phones | 26/333 | 122/333 | 78.4% |
| Step at the label boundary, same phones | 0/333 | 0/333 | 80.9% |
| Smooth half cosine, /am/ only | 0/5 | 1/5 | 92.2% |
| Step at the label boundary, /am/ only | 0/5 | 0/5 | 100% |

An annotation-based smooth rise reaches a plateau outside the midpoint interval. That alone can defeat strict order. At the same sampling times, all five observed lip-marker distances decreased across the inner gap and none gave complete monotonic closure. The inner change summed to 87.8% of their summed midpoint closure. For /ab/ it was 88.3% and /ap/ 79.3%. This is the timing of physical markers in one person. It cannot recover missing head or throat measurements in anyone.

### Looking directly at the lip motion

This check uses native measurements inside the annotated midpoint interval. Errors below are median RMS in units of each transition’s measured midpoint change. The last column allows the abrupt comparator to choose its best interior cut separately for every token. The half cosine has fixed anchors.

| Speech | Transitions | Boundary step | Linear | Half cosine | Best step |
| --- | ---: | ---: | ---: | ---: | ---: |
| Connected /am/ | 5 | 0.293 | 0.226 | 0.199 | 0.215 |
| Connected /ab/ | 4 | 0.221 | 0.155 | 0.128 | 0.220 |
| Connected /ap/ | 6 | 0.217 | 0.233 | 0.206 | 0.192 |
| Isolated /ama/, first two phones | 3 | 0.206 | 0.190 | 0.179 | 0.185 |
| Isolated /aba/, first two phones | 2 | 0.189 | 0.148 | 0.088 | 0.183 |
| Isolated /apa/, first two phones | 2 | 0.192 | 0.213 | 0.191 | 0.168 |

The half cosine beat the label step and the linear ramp in 4/5 connected /am/ examples and 3/3 isolated examples. The median number of interior samples was only five for connected /am/, compared with 25 for isolated /ama/. Moving the anchors 10 ms earlier or later changed the half-cosine wins over linear to 5/5 or 2/5 respectively. Across all 19 available connected /a u o/ to /m b p/ comparisons, the half cosine beat linear in 17/19 and the best step in 13/19. For isolated items those counts were 22/22 and 19/22. The result supports smooth **lip closure** as a reasonable candidate including for oral stops. The small sample, one speaker, overlap in data sources with the movement checks, and effect of a single 10 ms frame limit its force.

**Implication.** A useful next test would track full, deliberately voiced AUM, Oṃ, seeds and comparison closures with continuous synchronous measurements. Preserve original frame times and sample throughout each transition, including between annotation centers. Account separately for speaker, pitch, effort and sensor placement. A positive head/throat contrast cannot supply endpoints on the body, predict sensation or identify any of the seven regions.

## Reproduction and attribution

Run `python trajectories.py` after [timing.py](timing.py), [contacts.py](contacts.py) and [replication.py](replication.py). It reuses the external numerical caches, the frozen [headset phonemizer](https://huggingface.co/Cnam-LMSSC/phonemizer_headset_microphone) and the PB2007 archive. The aggregate output is `trajectories.json` in the research cache. `gaps.60` means at least 60 ms. F, T and B mean forehead/throat, temple/throat and forehead/temple log-power ratios. In `flank`, `triplet` counts the three known signs and `nominalFour` optionally assumes the interior samples occur in the expected order. Changes in /ma/, /mu/ and /mo/ use a negative sign to count declines. `symmetric` retains the original dB signs. `annotated.dense` lists errors in the order of the last table and half-cosine wins against boundary step, linear and best step. Two runs agreed on all shared aggregates. A separate calculation of the five connected /am/ cases using a sine squared instead of a half cosine reproduced all three median fixed-shape errors.

[VibraVox](https://doi.org/10.57967/hf/2727) is by J. Hauret, M. Olivier, C. Langrenne, S. Poirée and É. Bavu, Cnam LMSSC, CC BY 4.0. See [Hauret et al. (2025)](https://doi.org/10.1016/j.specom.2025.103238). [PB2007](https://doi.org/10.5281/zenodo.6390598) is by P. Badin, G. Bailly, A. Ben Youssef, F. Elisei, C. Savariaux and T. Hueber, GIPSA-lab, CC BY-SA. The marker comparisons are derived from the associated measured coordinates. See [Ben Youssef, Badin, Bailly and Heracleous (2009), Interspeech, pp. 2255–2258](https://www.isca-archive.org/interspeech_2009/youssef09_interspeech.html). Only aggregate contrasts are reported.
