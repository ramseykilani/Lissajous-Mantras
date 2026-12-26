# Does one axis emerge from other speech?

## Findings

**Independent speech geometry can suggest a rising reference or compact sweeps. It did not recover six local positions alongside a rising Oṃ.** The most promising rank result appeared after using one reader's separate calibration clips. The order of five time averages matched, but four spectral assignments missed and the modeled change in his recorded Oṃ failed the rising test. Choosing an axis directly by the five expected answers would mask this problem. With enough freedom, an axis can also fit **every other ordering** of the same five means.

See [the initial design](#plan-26-december-2026-utc) and [the exploratory extension](#follow-up-specified-after-the-first-run) below. The test assumes that a dimension learned from voice spectra could stand in for location. This assumption is open to challenge.

### Results with the geometry and direction frozen

The principal analysis uses 40 mean-removed log-mel bands, the dominant principal component learned from **17,719 reference frames in 853 texts**, quantile scaling and the unmodified sinusoidal radius. The first component accounted for 26.81% of spectral variance, the next two for 18.27% and 11.29%. The first component did capture differences in held-out sounds. It also placed U inside the A–M interval more often than the comparison I across the wider search.

| Held-out source | Short A | U | M | I | Mean position of Laṃ, Vaṃ, Raṃ, Yaṃ, Haṃ |
|---|---:|---:|---:|---:|---|
| Scholar readings | 42.2 | 49.1 | 53.3 | 80.7 | 46.3, 46.4, 43.5, 57.1, 51.4 |
| Other speech | 66.5 | 56.7 | 60.9 | 81.7 | 34.0, 48.2, 57.3, 54.3, 59.9 |
| Pronunciation exercises | 44.5 | 52.7 | 70.0 | 97.5 | 68.3, 61.3, 60.9, 72.6, 65.3 |

Values are percentages of the projected axis. The first four columns use the median over text means. A clip serves as a text for the exercise series. The last column averages the 17 positions across time and texts within a sound. No lower syllable had both a unique peak region and over half the simulated power in its own region in this primary calculation. Its five median spans in the exercises were 51.9%, 53.1%, 57.8%, 57.4% and 52.1%, all greater than the recorded Oṃ's 47.5%. The reader's Oṃ ended 11.6 points above its start.

| Source | Axes | A below M | A < U < M | A < I < M | Correct lower mean order | Most lower spectral matches together¹ |
|---|---:|---:|---:|---:|---:|---:|
| Scholars | 144 | 136 | 62 | 24 | 0 | 1 |
| Other speech | 144 | 94 | 37 | 23 | 3 | 2 |
| Exercises | 72 | 50 | 32 | 12 | 0 | 2 |

¹ Largest count of the five passing the peak and power criterion together, over both amplitude rules. Also requiring a smaller extent than the reader's Oṃ reduces the exercises maximum to one. No axis with the right mean order simultaneously placed A, U and M in order. Across the 72 settings comparable between all three sources, none reproduced the A–U–M ordering on all three. A and M were used only for the initial sign choice in training. This transfer test never changes the direction of the Studio animation.

* The 144 settings are two centering conventions × two spectral representations × two standardizations × nine directions × two scales. The 72 shareable settings omit sentence centering. Applying two amplitude rules gives **720 evaluations**. These are correlated, including repetitions. For example, rescaling the features before solving both sides of the variance ratio can yield the same direction in original coordinates. The 360 sets of class means and spans give 307 distinct summaries within sources when rounded to nine decimals on this run. This is a duplicate check, not a sample size.
* Scholar observations comprise 514 lower examples and 27 Śaṃ, 26 Ṣaṃ, 7 Kṣaṃ examples. Altogether 574 occurred in 454 texts. The 608 reserved scholar texts with reference anchors include texts without an eligible final event. The other partition has only 92 lower examples from 24 texts, including Laṃ in four and Haṃ in three, with no eligible Brow alternatives. Its short A control has six texts. Exercises include one Laṃ, one Śaṃ, one Ṣaṃ, one Oṃ, and no Kṣaṃ. A written nasal does not identify the precise articulation.
* Among the 144 scholar axes with the standard radius, Śaṃ, Ṣaṃ and Kṣaṃ met the Brow criterion 2, 4 and 2 times. Neither sibilant met it in the 72 exercises settings. The single example where Oṃ gave a majority at Crown was revealing. Its simulated Crown share reached 99.9985% under narrow diffusion in cepstral space, but its entire span was just **0.795%**. Every exercise syllable's mean, including the controls, lay between 96.9% and 97.3%. A high isolated power share is compatible with almost no useful distinction.
* In the exercise data, 16/72 settings produced five shorter median excursions and 10/72 did so for all seven unrelated control sounds. The feature minimizing within-syllable variance relative to total variance produced five shorter sweeps in 8/8 versions and seven shorter control sweeps in 4/8. The eight versions come in pairs with duplicated units. None ordered A–U–M for this reader. A nonlinear coordinate can also be unstable when A and M give very little directional separation. In seven of the 72 training directions the calibration-median difference is below 1% of the training interquantile difference.

### What changed after using the reader's own A and M?

A speaker-specific check was suggested by the initial results. The geometry still came from other people and other consonants. This version uses the sign from the reader's short A and initial M in ma, the ordinary training percentiles, and the linear feature learned to minimize variation within the 570 unrelated training syllables. It leaves U out of calibration. Its A, U and M reference medians map to **18.3, 25.0 and 29.5%**. Oṃ is an independent test clip, not a concatenation of those three controls.

| Speech exercise | Temporal mean | Median span | Sampled peak | Power in assigned region |
|---|---:|---:|---:|---:|
| Laṃ | 13.8% | 22.8% | 18.8% | 3.5% |
| Vaṃ | 16.1% | 20.9% | 18.4% | 84.9% |
| Raṃ | 19.7% | 28.5% | 16.8% | 41.5% |
| Yaṃ | 20.1% | 28.0% | 27.3% | 3.3% |
| Haṃ | 23.3% | 31.4% | 32.8% | <0.01% |
| Śaṃ | 27.8% | 37.2% | 37.1% | <0.01% |
| Ṣaṃ | 34.4% | 52.2% | 31.6% | <0.01% |
| Oṃ | 17.1% | 38.0% | — | <0.01% each in Brow and Crown |

With Śaṃ, all six means rise and every excursion is smaller than Oṃ. All six means lie between 13.8% and 27.8% of the scale, however, and only Vaṃ passes the spectral test. Raṃ and Yaṃ differ in mean by just 0.39 percentage points. Oṃ fails the rise check by 35.5 points from first to last frame. The spread of an actual recording need not match the smooth motion of a meditative exercise. Using the distribution of training scores as the scale instead puts 54.9% of Śaṃ's and 88.0% of Ṣaṃ's simulated power at Brow while losing **all** five lower spectral matches. This is another reason to test the entire map together.

**Recreate the six-in-order case.** Inspect `extra.detail` and `extra.reader` at key `stable/7500/40/-30/full/a/initial/quantiles` in `manifold.json`. In the table, the rank is the arithmetic mean over every time sample and recording within class. The width is the median of recording ranges. Use the following calculation to regenerate both figures directly from the cached data without reading the published result.

```python
import numpy as np
import manifold as m
ref,_=m.split()
feature,scale,old=m.adaptive_projector(ref,False,7500,"stable")
raw=m.records()[0]["aruna"]
def spectra(s):
    return np.stack([m.sample(x,40,-30)["logMel"] for x in raw[s]])
a=np.median(feature(spectra("a")[:,4:13].mean(axis=1)))
nasal=np.median(feature(spectra("ma")[:,1:5].mean(axis=1)))
fn,swap=m.calibrations(a,nasal,scale,old)
for s in ["laṃ","vaṃ","raṃ","yaṃ","haṃ","śaṃ","ṣaṃ","oṃ","taṃ","daṃ","kaṃ","gaṃ","saṃ","naṃ","maṃ"]:
    h=fn["quantiles"](feature(spectra(s)))
    print(s,len(h),round(h.mean(),6),round(np.median(np.ptp(h,axis=1)),6),h[:,0].mean().round(4),h[:,-1].mean().round(4))
```

1. Fit one linear form w on every accepted control event in training, with 17 frames per event. For x the 40-band log-mel vector and μ the global mean, let V be the average of (x − μ)(x − μ)ᵀ. Construct C similarly after subtracting each event’s own temporal mean instead. Minimize wᵀCw subject to wᵀVw = 1. Whiten on the 39 directions with eigenvalue greater than 10⁻⁸ of the maximum. The minimum ratio is 0.07132327. The training controls span 20 different consonants. They are disjoint from the probe texts.
2. For the 17,719 separate reference frames, find the 2.5th and 97.5th percentiles of wᵀx. Choose the sign from the difference between the reader's two independent sets of calibration clips. If that sign changes, reflect **both** endpoints as well as the axis. Apply a common affine map from this interval to [0.025, 0.975], clipping beyond the interval. There is no per-syllable scaling.
3. Isolated scoring uses 16 kHz audio and 40 ms Hann windows on the same 40 filters spanning 80–7,500 Hz. Find pairs of adjacent frames above the −30 dB gate on 5 ms hops. Sample 17 evenly spaced centers between the first and last eligible edges. Use zero padding at file boundaries, remove the mean of log power across filters at each frame. For each clip, [interpolate](acoustic_path.py) these scalar positions with half cosines, use the usual sinusoidal radius and compute the 1,024-sample, 256-interval carrier. Normalize each power spectrum in the band before averaging across the clips in its class.
4. In this run the Oṃ exercise begins at **40.55%** and ends at **5.00%**. The change is −35.55 percentage points. The change from the first four to the last four frame mean is −12.71 points, frame 5 to frame 13 is −6.49 points and the linear trend over normalized time is −17.10 points. Six of 16 adjacent steps rise. The upper comparison is particularly fragile. Śaṃ falls only 0.85 points below Oṃ in extent. Six of seven unrelated controls are also shorter than Oṃ. Kaṃ spans 42.56%. The five open examples la, va, ra, ya and ha have group means of 14.8%, 25.3%, 25.4%, 25.1% and 23.5%.

A resampling check held the calibration fixed. Laṃ, the two Brow alternatives and Oṃ each have a single example. In 10,000 resamples with replacement within each lower sound, 37.35% retained the first five means in order, 84.95% retained five smaller spans and only 30.66% retained both. Including Śaṃ retained both properties in the same 30.66%. With Ṣaṃ the fraction was zero. This tests sensitivity to clip choice within one person's exercises, without estimating between-speaker confidence.

The follow-up used two learned directions, two feature representations, two A and two M definitions and three calibrations. In addition to the ordinary quantile and cumulative scales with direction from the reader, the third calibration linearly spans the axis between A and M before clipping. Apply each to 12 combinations of frame length and edge definition, plus two center-frequency cutoffs at 1,000 Hz and 3,500 Hz for the primary timing. The lower-band conditions remove the mean again in the retained channels. These calculations use the unmodified radius.

* Among **672 combinations**, 37 yielded all five means in order and five smaller extents than the reader's Oṃ. The U control was between A and M in 27 of those. Including Śaṃ in the rank and width test left 23 combinations, or 19 with the U check. Including Ṣaṃ instead left 11, or seven with U. None of these six-way solutions preserved a rising Oṃ. The same grid also produced 14 distinct six-way rankings with all spans smaller in the Śaṃ comparison, six in the Ṣaṃ case, counting the desired order in each.
* In **all 27** the independent Oṃ clip failed the rising test. Its end fell at least 5.39 percentage points below its start. To check quieter edges after seeing the endpoint result, compare the averages of the first and last four frames, compare the 25% and 75% frames, and fit a line over all 17. All three alternate changes were negative in every case. The middle-half change alone missed by at least 6.37 points. This rules out these candidates as a shared rising reference for this example. It leaves the rising practice movement itself untouched.
* Only one of the 27 also gave smaller spans for all five when compared with an Oṃ exercise by another reader with no individual calibration. None of the 672 ranked the five open syllables la, va, ra, ya, ha in order. No combination met the spectral criterion for more than two lower seeds. In particular a different syllable's closure or different vowels can change the result.
* A related adjustment using disjoint reference texts in each connected source also failed. Neither source gave all lower means in order with that adjustment, or even two simultaneous spectral matches. Only 33 scholar and three other texts provided short A calibration. This uses a common direction within a corpus, without individual speaker calibration.

The broader follow-up was prompted by an observed near miss. Combining its best single measure with the best measure from another setting would answer a different question.

### Can a flexible projection recover the order by construction?

Let each row of D be the unit vector pointing between adjacent class means of log-mel features in the tested order. Seek a *single* unit direction w for every source and split. The minimum adjacent projection is bounded by every convex combination of rows. For nonnegative coefficients p with sum 1,

```
min_j (D w)_j ≤ pᵀ D w ≤ ‖pᵀD‖₂.
```

The calculation minimizes the infinity norm of the combined vector by linear programming, then checks its Euclidean norm directly. A direction extracted from the dual supplies a lower bound if its minimum row projection is positive. These are optimistic bounds on directional separation, in cosines relative to the length of each pair difference. No fitted w sets a movement or a body coordinate.

| Number of scholar groups | Adjacent comparisons for proposed order¹ | Demonstrably feasible orders out of 120 | Verified lower bound² | Verified upper bound² |
|---|---:|---:|---:|---:|
| 1 | 12 | 120 | 0.07859 | 0.16143 |
| 5 | 28 | 120 | 0.05866 | 0.09662 |
| 10 | 48 | 120 | 0.02232 | 0.03123 |
| 20 | 83 | 82 | 0.00117 | 0.00154 |

¹ Four adjacent differences per possible five-class group, plus the exercise and other speech comparisons. Unobserved pairs are omitted. Each permutation gets a separate direction, consistent across sources. ² Bounds on the best achievable minimum separation for the proposed order, rounded outward. The fitting algorithm sees the correct ordering in **this diagnostic only**.

There is considerable freedom even when a single direction must reproduce the same order in multiple data partitions. Requiring at least three texts on either side of each difference removes many constraints, especially for the isolated examples. All 120 orders then fit even at 20 groups. For just the last four frames with 20 groups, the upper bound for the proposed order over all sources was below 10⁻¹². Sparse groups may contain only one observation. These calculations do not assume that any of the candidate orders is drawn randomly. A direction that achieves arbitrary rank need not put any class in a specified band, enforce small spans or yield the desired Fourier spectrum. The bound applies before applying nonlinear scales and clipping.

### Reproduction

Run `python manifold.py` from `research/physics` after the Studio export, [lesson preparation](lessons.py) and [speech frame analysis](speech_frames.py). It uses the shared caches and creates `manifold.json` in the temporary data directory. The fields `counts`, `axes`, `results`, `summary`, `means` and `extra` hold group totals, geometry diagnostics, per-setting aggregates, the core counts, projection bounds and follow-up results. The two upper sibilants are separate test alternatives. Reference frames marked `a`, `u`, `i` and `m` come from aligned anchors or the separate isolated examples.

Replaying the full 720 evaluations reproduced all core and initial follow-up statistics exactly in the same environment. Moving Oṃ to the end of the reader's input array changed these diagnostic values by less than 2 × 10⁻¹⁶. The program verifies separation by hash, sign invariance in a synthetic control, two known feasibility cases, training-to-landmark consistency for all diffusion fits, variance normalization and agreement of the second implementation of the stable direction with the first. Maximum landmark extension error was below 3.3 × 10⁻¹⁴ in standardized eigenfunction units. Every target assignment enters only in evaluation or the adversarial feasibility test. No target-derived feature appears in Studio.

## Plan, 26 December 2026 UTC

Written after inspecting the existing [A–U–M projections](SPEECH_AXIS.md), [subtraction results](CONTRAST.md), data fields and class counts, before fitting these directions. The desired associations are known. This is exploratory. The question is whether a *shared direction learned without the seed examples* predicts a rising acoustic reference and smaller, spatially separated excursions of other sounds. A sound spectrum is not a body's vibration spectrum. No rank, range or direction here is a measurement of interoception.

### Strict separation by text

Use the existing [Su-śrotā dataset](https://huggingface.co/datasets/prathoshap/sushrota-sanskrit-asr-data), credited to Prathosh A. P., IISc Bengaluru under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), and the 40 ms spectra in [speech_frames.py](speech_frames.py). These are text hashes, with no guarantee of speaker separation. The [Vakyansh model](https://huggingface.co/Harveenchadha/vakyansh-wav2vec2-sanskrit-sam-60) supplies a character clock, with onset labels hidden during event alignment. Keep the reference labels already selected there. Exclude every wild text from fitting. Divide scholar texts into three disjoint groups.

* Learn geometry, direction and scale on the 853 text groups with reference frames and **no extracted event**. The reference frames were sampled near marked vowels, M and N in speech. The sample is therefore selective. No reference phone identity is used by the geometry or scaling. Use the labels for short A and M only to make increasing direction point from their first training median to the second. No end position is assigned to A, U or M.
* For methods that need a time derivative, use 570 C+anusvāra events in 394 other scholar texts without any extracted probe event. They must pass the nasal agreement check. Use no specific control consonant labels in the learning objective.
* Test every accepted C+anusvāra probe from any group with a probe, one spelling per consonant. Include Śaṃ, Ṣaṃ and Kṣaṃ separately where available. No scholar or wild event supplies an independent standalone Om. Test increasing A, U, M on reference frames from the withheld scholar texts and all wild references. Inspect I instead of U as a control. Apply the same learned coordinates to other speech and to [A. K. Aruna's pronunciation exercises](https://upasanayoga.org/SG-Tutor.htm), noncommercial use under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). There is one Oṃ from this reader. Use it only as a test. Compare the five and the seven unrelated isolated controls from [CONTRAST](CONTRAST.md). An isolated exercise has its own active-level reference, so report sentence-centered measurements separately in the connected sources only.

### Unsupervised directions

Use the same 40 log-mel values with frame mean removed as in the previous analysis. Repeat with utterance centering, 12 nonconstant cosine coefficients, and standardization from the training sample. Compare three families, each without positional targets.

1. Use the first principal component as primary. Test the next two components as controls. Report variance fractions. See [Jolliffe & Cadima](https://pmc.ncbi.nlm.nih.gov/articles/PMC4792409/).
2. Compute the first nonconstant eigenfunction of a Gaussian random walk. Use squared distances divided by their training pair median, with bandwidth factors 0.25, 1 and 4. Sample one frame per training text using a fixed seed. Extend by the same normalized weights on those same landmarks divided by the eigenvalue. Check extension at the landmarks. See [Coifman & Lafon](https://doi.org/10.1016/j.acha.2006.04.006).
3. Find the linear direction of least average squared frame-to-frame change relative to variance of the 17 frames of the unrelated training events, using regularization only to handle numerical degeneracy. Compare a direction of least total within-trajectory variance relative to all-frame variance and a fastest-changing control. This tests whether preferring *slow movements* learned from ordinary syllables uncovers distinct local sweeps in new syllables. Time is normalized separately per event. See [Wiskott & Sejnowski](https://pubmed.ncbi.nlm.nih.gov/11936959/).

Map training percentiles 2.5 and 97.5 to Studio's existing 0.025 to 0.975 range, clipping values beyond those limits. Compare the empirical cumulative distribution on the same training references. Check the 17-frame extent, temporal means and [joint spectral criterion](../SWEEPS.md), with the radius and relative-pressure alternatives of [acoustic_path.py](acoustic_path.py). For connected speech the width check is against the full Studio span. For isolated clips also require a smaller median span than the observed Oṃ on the same axis. Inspect Oṃ's extent, change in position and shares in both upper regions separately. The Om direction in Studio stays fixed. Use total power normalized per event, then equal weight per text within sound. Never choose a model by the resulting label agreement. Describe sensitivity over the whole grid. These are correlated analyses.

### A broader necessary test for plain linear projections

After evaluating the blind hypotheses, ask whether **any** single affine direction on the original log-mel frames can order the five class means consistently. For each source take the difference between adjacent class means of per-token temporal means, with equal text weights per class. Also split the scholar texts into 5, 10 and 20 groups by the pre-existing normalized hash modulo the group count. Include only pairs present on both sides in each split. Repeat for the whole pass, the first four and last four frames. Positive combinations of adjacent differences that cancel certify a limit on minimum directional separation. Verify using the actual residual. This uses the known order to challenge a family, never to set a trajectory or choose an axis. A statement about means before clipping cannot settle a question about nonlinear trajectories, peaks or power.

### Follow-up specified after the first run

The slowest result by **within-event variance** gave all five smaller spans than Oṃ in the one reader's exercises and put their means in strictly decreasing order in six of eight settings. Changes of feature units duplicated the same model. His A and M calibration examples also had the opposite order on this scholar-trained coordinate in the full-spectrum version. This suggests a testable issue with transfer of the *sign* of the learned axis to a new reader.

Keep that training geometry fixed. Use only separate reference clips to set a reader's A-to-M orientation, compare reorientation alone and a linear A–M calibration before clipping, and withhold the probe syllables, Oṃ and U from calibration. Test short and long A, M from the onset of ma and from final written m in kam/tam/dam/gam/sam. Use both feature representations, both original training scales, 25/40/60 ms and all four active-edge settings from [ISOLATED](ISOLATED.md). Keep the PCA primary as a control. Compare another Oṃ pronunciation from [Tito Dutta](https://commons.wikimedia.org/wiki/File:Om.ogg) with no personal calibration available, and test the five separate open consonant-plus-vowel examples where there is no nasal. Check sensitivity to removing high bands. Check the sign in a new connected partition where disjoint A and M examples permit it. This extension is exploratory even if it succeeds. An axis calibrated on A and M cannot provide independent evidence that it puts those calibration medians in order. Verify whether U falls between them and whether *different* Oṃ examples rise through a wider part of the ruler.

For the affine order test, enumerate all 120 possible orders of the lower classes under the same favorable assumptions. Check the effect of requiring at least three texts in each class being compared. These are selection diagnostics on dependent samples.
