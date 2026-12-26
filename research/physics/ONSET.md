# Where does the final sound actually begin?

**Equal thirds are one possible instruction. The two pronunciation exercises give no stable common estimate.** A change in the spectrum leaves about 33–39% of the voiced interval in Aruna’s Oṃ and 42–44% in Dutta’s. On the complete ascending Studio path the default voiced estimates give 45.5% and 39.5% of the remaining carrier power in Brow. The same calculation with equal thirds gives 63.6%. The acoustic change has no verified M annotation in either clip. [Results and limits](#results)

[DIRECT](DIRECT.md) compares instructed timing schedules. A split at two thirds has a surprising consequence for Studio’s last third. Here the split is estimated without using that fraction, the formula for height, the guide marks, or the desired outcomes. This is a secondary analysis designed after seeing [earlier comparisons of these same exercises](RULERS.md), the file counts and the [phase result](DIRECT.md), before computing the new estimates. There is no new blind test of the seven-place hypothesis.

## Sources and scope

Use only the pronunciation exercises already identified in [ISOLATED](ISOLATED.md) and [RULERS](RULERS.md). [A. K. Aruna’s Sanskrit Reading Tutor](https://upasanayoga.org/SG-Tutor.htm) is used for noncommercial research under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). [Tito Dutta’s separate Oṃ](https://commons.wikimedia.org/wiki/File:Om.ogg) is CC0. One example from each source can check plausibility. Neither supplies a population estimate or an annotated M onset. A nasalized vowel or anusvāra need not involve an audible, sustained labial closure.

For a timing check use [Badin, Bailly, Ben Youssef, Elisei, Savariaux and Hueber’s PB2007](https://doi.org/10.5281/zenodo.6390598), CC BY-SA, as in [Ben Youssef et al., 2009, p. 2256](https://www.isca-archive.org/interspeech_2009/youssef09_interspeech.pdf#page=2). They describe alignment followed by manual correction. This release contains phone boundaries, synchronized microphone data and 100 Hz electromagnetic articulography for one French speaker. Acoustic labels and movement are separate references. Neither measures sensation. Reuse only the existing local cache and report derived values. No source recordings are distributed.

## Analysis plan

1. Start with the same 40 ms Hann windows, 5 ms edge grid and −30 dB active edges as [ISOLATED](ISOLATED.md). Compare 25 and 60 ms windows, −20 and −40 dB edges, 1–99% of frame power, and the strongest contiguous run at each level. The earlier study observed interrupted activity in Dutta’s example, so show both main and strongest-run results. Use 64 observations at the midpoints of equal intervals. Repeat with 32 and 128. Label-free fitting uses the 40-band centered log Mel spectrum first. Repeat with cepstral coefficients, smoothed log spectra and square-root power as defined in [RULERS](RULERS.md). Retain every combination.
2. Find the single break minimizing within-part squared error, with at least two frames each side. Report the fraction of total variation explained and compare to a null of oral examples. This detector always splits a changing sound, including an open vowel with a fading end. It cannot by itself identify M.
3. Separately estimate the oral-to-nasal split using independent Aruna reference clips. Use the middle half of each a, ā, u and i for four oral prototypes. Use the 11/16–15/16 portion of each kam, tam, dam, gam and sam ending as a common final m reference, skipping the very end. Repeat with a reference from the 1/16–5/16 portion of ma. Take medians of clip means. Assign each observation before the split the squared distance to its nearest oral prototype and each observation after it the squared distance to the nasal prototype. Minimize total loss over all possible splits, including all oral and all nasal. Flag full collapse. Require at least two frames each side for a usable split. Check /m/ specificity against open controls at matched consonants, with the whole initial consonant held out of final m training. Use independent written anusvāra exercises as an additional comparison. Also compare the seven short C+aṃ spellings as recorded.
4. Test all adjacent vowel-to-m pairs in PB2007. Use the combined labeled interval, hiding the internal boundary from the detector. Compare with a fixed midpoint, estimate signed error and median absolute error, and bootstrap mean improvement in absolute error resampling entire files. Report the oral o and o^ subset. As a movement control, fit the same break to the Euclidean distance between upper and lower lip sensors and measure the direction of the difference. Check other endings b, n and d to distinguish bilabial closure, nasal sound and general phone changes. Keep the original French boundaries distinct from separate source-specific exercise edges. These short transitions and a different language are a test of the method’s limits.
5. Compare all valid inferred durations with [the analytic Brow-majority interval](DIRECT.md) for the full Studio sweep only after estimating the cuts. Also check the hard-gated Studio carrier directly. Keep sensitivity ranges and counts separate from statistical confidence limits. An acoustic break cannot locate the body or establish how durations should map onto Studio time.

## Follow-up after the first run

Dutta’s −30 dB break fell just before his −20 dB active interval began. It might identify the start of speech. Also, independent Aruna final-m prototypes recognized the original reader’s controls well by gain and failed on French cases. These observations prompted two additional checks. Both are exploratory.

* Separate periodic voice from generic acoustic activity. Use [Boersma’s window correction for autocorrelation](https://www.fon.hum.uva.nl/paul/papers/Proceedings_1993.pdf#page=3), borrowing [Praat’s raw autocorrelation defaults](https://www.fon.hum.uva.nl/praat/manual/pitch_analysis_by_raw_autocorrelation.html) of 75–600 Hz, 40 ms Hann windows, a local amplitude threshold of 0.03 relative to the clip and a periodicity threshold of 0.45. Use the existing 5 ms hop and integer lags. Pick the contiguous voiced run with greatest total power, dropping one-frame runs. Check periodicity 0.35 and 0.55, amplitude 0.01 and 0.1 and all their combinations. Record the power retained. This is a simple edge rule. It omits pitch path optimization and interpolation. Apply it to the Oṃ examples and matched open, explicit m and anusvāra exercises. It can exclude legitimate unvoiced sounds or breathy ends. No part of this rule determines the final phase length.
* Compare the spectral **change** with independent changes in PB2007 to reduce sensitivity to a constant recording filter. Stay with 40 ms, 64 frames and log Mel spectra. At the fitted break, subtract the mean before from the mean after and divide by the length of that difference. Classify the resulting unit vector by the nearest normalized class average using m, b, n and d. Check PB2007 with the entire test file left out. In transfer to the exercises, compare the cosine with the French m average as a continuous score on matched oral and explicit m controls. Test the training-free break at the original edges, −20 dB, 1–99% and the periodic edges. This classifier must pick a winner even if all four are poor. It cannot confirm physical lip closure.

## Endpoint uncertainty, additional checks

The initial 40 ms log Mel estimates gave two different splits, even after removing quiet edges using periodic voice. Keep these estimates fixed. Check if **one common set of endpoints** could yield a majority for both readings under these splits. Use the original Studio clock and amplitude. Check the standard grid of 4,656 rising pairs, especially pairs beginning and ending in the lower and upper thirds respectively, pairs beginning in Root, and pairs visiting all seven. Compare the default periodicity setting with all nine settings, with their ±1/64 timing sensitivity and with the earlier instructed schedules. Recheck the corresponding regional carrier assignments at all three resolutions. Also derive continuous limits on the start and end from both a regional majority and the stronger exact-center coincidence. These are diagnostic checks made after viewing the leading timing estimates. A pair chosen using the scores would be calibration.

## Results

### How much time remains?

For the original 40 ms, 64-step log Mel break, a row gives the acoustic interval analyzed, the fitted break in the source file, and the fraction left. Only then transfer that fraction to Studio’s **unchanged** 0–100% rise. Power refers to the final portion of the [Studio carrier](DIRECT.md#competing-timings-and-a-numerical-check), retaining the phase and cutting at the fitted time. It is measured in the displayed band on the standard 256-interval grid. The acoustic spectrum supplies timing only. “Peak” requires over half the power and every bin within 1% of the maximum in Brow.

| Reader and edge rule | Span (ms) | Break (ms) | Left | Brow area | Brow power | Crown power | Brow peak |
|---|---:|---:|---:|---:|---:|---:|---|
| Aruna, −30 dB, either rule | 35–540 | 366.4 | 22/64 | 56.8% | 59.1% | 23.9% | yes |
| Aruna, −20 dB, active | 45–500 | 357.8 | 20/64 | 67.5% | 66.9% | 28.2% | yes |
| Aruna, 1–99% | 90–440 | 325.2 | 21/64 | 61.7% | 64.9% | 25.8% | yes |
| Aruna, periodic | 85–535 | 359.2 | 25/64 | 45.2% | 45.5% | 19.0% | no |
| Dutta, −30 dB, active | 35–1,275 | 461.3 | 42/64 | 20.4% | 20.2% | 8.5% | no |
| Dutta, −30 dB, strongest | 205–1,000 | 478.3 | 42/64 | 20.4% | 20.2% | 8.5% | no |
| Dutta, −20 dB, either rule | 480–820 | 671.3 | 28/64 | 37.3% | 37.4% | 15.5% | no |
| Dutta, 1–99% | 490–800 | 669.2 | 27/64 | 39.6% | 39.5% | 16.6% | no |
| Dutta, periodic | 480–810 | 670.8 | 27/64 | 39.6% | 39.5% | 16.6% | no |

The default periodic rule retains **99.57% and 98.57%** of summed analysis-frame power respectively. The break explains 62.7% and 72.0% of spectral variation, compared with 52.7% and 13.7% at the original active edges. In Dutta’s recording both −30 dB breaks occur before the default voiced span begins. The −20 dB, cumulative-power and voiced estimates agree within 2.1 ms.

Across nine periodic settings, Aruna gives 21/64 once, 22/64 twice and 25/64 six times. Only the three settings with the highest amplitude threshold cut the end at 485 ms and pass the full-path Brow peak test. Dutta gives 27/64 three times and 28/64 six times, with zero passes. These are alternate analyses of **two clips**. For comparison the [published instructions and commentary](DIRECT.md#competing-timings-and-a-numerical-check) leave 1/3, 5/11, 1/2 or 2/3, yielding 63.6%, 34.9%, 29.9% or 19.9% Brow power. The instructions cannot supply a universal measured duration.

### Could different endpoints rescue the result?

Let `d` be the final time fraction, `x = (1−cos πd)/2`, endpoints `a < b` in [0,1], and `L = (b−a)x`. Area weighting is uniform on `[b−L,b]` by [the height derivative](DIRECT.md#why-time-within-om-matters). For Brow `[l,r] = [.7875,.9375]`, a majority is equivalent to

```
2 max(0, b−r) < L < 2 (min(b,r)−l).
```

This follows by requiring `min(b,r) − max(l,b−L) > L/2`. Solving the upper bound for `a` gives the **least restrictive start** at `b = r`, since its lower bound decreases up to that point and then increases. Therefore `a > r − .30/x` for every successful choice of end. A start in Root (`a < .09`) requires **d below 40.567%**. A start in the lower third requires **d below 49.780%**. On full travel the exact interval is 23.005% to 36.901%, excluding the endpoints. These limits concern oval area. Fourier peaks are checked separately.

The area mean is `b−L/2`, maximized for fixed `a` at `b = 1`. To reach exactly .875 requires `a ≥ 1−.25/x`. No fixed nonzero excursion can maintain that exact mean at two different durations. The table shows rounded restrictions on continuous starts and separate counts among the **63** whole-percent paths entering all seven regions. A dash means the bound adds no restriction.

| Time left | Start for majority | Start for exact .875 | Area majority | Power majority | Brow peak |
|---|---:|---:|---:|---:|---:|
| 21/64 | — | — | 63 | 63 | 47 |
| 22/64 | — | ≥5.41% | 63 | 63 | 25 |
| 25/64 | >3.27% | ≥24.60% | 15 | 13 | 0 |
| 27/64 | >14.49% | ≥33.95% | 0 | 0 | 0 |
| 28/64 | >19.21% | ≥37.88% | 0 | 0 | 0 |

The two Dutta rows put an exact .875 mean beyond reach even from the lower third. At 27/64 the best seven-region power share is 45.8%. The timing uncertainty matters. Moving the 670.8 ms break later by **5.35 ms** would bring a Root start just into mathematical reach for an appropriate end. Full travel requires a shift of about 17.45 ms, or 9.73 ms in Aruna’s default voiced case. These are conditional thresholds, with both edges held fixed.

For a **common placement** for both readers, count the 1,156 pairs starting in the lower third and ending in the upper third. Each pair must pass every timing in the row. The last two columns additionally require agreement on the 128, 256 and 384 carrier grids.

| Timing set | Area majority | Power majority | Brow peak | Power on all grids | Peak on all grids |
|---|---:|---:|---:|---:|---:|
| Both original −30 dB | 0 | 0 | 0 | 0 | 0 |
| Both default periodic | 150 | 149 | 6 | 142 | 1 |
| All nine periodic settings | 98 | 100 | 0 | 93 | 0 |
| Same, also ±1/64 | 60 | 58 | 0 | 53 | 0 |
| All nine plus instructed timings | 0 | 0 | 0 | 0 | 0 |

The sole broad pair surviving both default periodic estimates on all grids is **33–100%**. It misses the lower regions and fails when all nine voice settings are included. Allowing arbitrary starts and ends yields 392/4,656 peak matches on all grids for the nine settings, and 134 even with the instructed timings included. Starting high can make this easy. Neither result selects a broad reference sweep. Only the area bounds apply to the continuous domain.

### Does a break identify M?

**Timing check.** With the outer phone boundaries given, the original log Mel method locates 73/78 French vowel–m boundaries within 20 ms. Median absolute error is 5.39 ms versus 10 ms for a midpoint, with a median signed error of +2.58 ms. Mean absolute error improves by 9.05 ms (95% percentile interval 6.01–12.40 ms from 10,000 resamples of the 71 files). All 14 o or o^ transitions meet the 20 ms criterion, with median absolute error 3.83 ms versus 15 ms. The lip-distance break shows decreasing separation on 77/78 examples, a median timing bias of −11.48 ms and median absolute error of 14.69 ms. Acoustic and movement boundaries differ. This one-speaker check cannot set an error bar for the Oṃ clips. The analysis windows can include context just outside each labeled interval.

**Specificity check.** The same method finds 57/83 b, 80/101 n and 62/101 d transitions within 20 ms. It also splits all 50 open Sanskrit controls. Its variance gain ranks explicit m against open controls with area under the ROC curve (AUC) 0.466, near chance. With the consonant held out, both Aruna prototype methods give AUC 1.000 for explicit m and 0.986 or 0.993 for anusvāra, though they also return splits for 33 or 24 open controls. On French m they give only 11 or 45 usable splits out of 78, with median absolute errors of 85 or 26.88 ms on the usable cases.

The normalized change classifier identifies 217/363 French endings including 52/78 m with files held out. Transferred to the default voiced exercises it selects m for only 3/18 explicit m, 4/50 open and 0/14 anusvāra examples. Its continuous m score gives AUC 0.771 and 0.896 respectively for explicit m and anusvāra against open controls. Both Oṃ changes are closest to its d class. That forced choice shows the transfer problem and gives no evidence that either reader said d.

### Did any other settings work?

Each row uses 252 settings. Durations summarize the usable fits. The last three counts test the full Studio rise for Brow.

| Fit | Reader | Usable | Remaining time, min / median / max (%) | Area majority | Power majority | Brow peak |
|---|---|---:|---:|---:|---:|---:|
| Break | Aruna | 252 | 29.7 / 36.7 / 46.9 | 133 | 125 | 86 |
| Break | Dutta | 252 | 27.3 / 59.0 / 67.2 | 6 | 6 | 6 |
| Final m | Aruna | 231 | 29.7 / 35.9 / 81.3 | 145 | 143 | 73 |
| Final m | Dutta | 146 | 20.3 / 45.3 / 93.8 | 3 | 3 | 1 |
| Initial ma | Aruna | 228 | 24.2 / 35.9 / 71.9 | 117 | 117 | 91 |
| Initial ma | Dutta | 182 | 12.5 / 45.3 / 94.5 | 9 | 9 | 5 |

All six Dutta break matches cut at 916–926 ms, **after** every voiced run ends. The original final-m prototype leaves 23/64 for Aruna and classifies Dutta’s entire clip as nasal. The ma reference leaves 33/64 and 31/64. Of 756 settings only three give a Brow power majority for both. All use 60 ms log-linear spectra, the strongest −30 dB run and the final-m reference. Only the 32-step version also passes the peak test for both. It gives Dutta a 35–1,030 ms interval and improves the constant fit by just 0.47%. Both 64 and 128 steps lose the joint peak match. Selecting the 32-step result would fit the target.

For the original Aruna settings the final-m reference gives median remaining fractions of **34, 37, 42, 52, 42, 30, 23%** for laṃ, vaṃ, raṃ, yaṃ, haṃ, śaṃ, ṣaṃ respectively (1, 10, 6, 9, 3, 1, 1 clips). The label-free break gives 67, 35, 41, 70, 78, 61, 58%. Initial consonants provide another possible break. Neither sequence supplies a progression of bodily locations. See the [shared vowel and nasal path constraint](PREFIX.md).

### Reproduction and a decisive next check

Run `python onset.py` here after the [Studio export](../export.mjs), [lessons cache](lessons.py) and PB2007 archive are available in the external cache specified by `STUDIO_PHYSICS_DATA` (see [reproduce.py](reproduce.py)). [The script](onset.py) writes `onset.json` to the external cache. It tests known breaks and exhaustive least-squares splits, compares the independent intersection formula with integrated area and checks the continuous bound from both sides. The file retains every exercise setting, 444 French comparisons and the follow-up checks. Counts describe sensitivity on shared clips.

A useful independent check would withhold speakers, measure Oṃ at natural and instructed durations, and mark acoustic transition, lip closure and nasal airflow separately without access to the model. Fix the edge rule, time mapping and endpoints before reading the results. Establishing a bodily trajectory would still require independent observations at the proposed locations.
