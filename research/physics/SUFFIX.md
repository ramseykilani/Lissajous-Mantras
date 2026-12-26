# Would any shared vowel or ending solve the problem?

## Test fixed before evaluating the inequalities

The [onset bound](PREFIX.md) leaves the suffix unchanged and the [time selection test](WINDOWS.md) leaves the frequencies unchanged. This experiment reverses the first question. Keep the actual motion through the initial release. Let the vowel and closing gesture change in the **same** way on each of the four semivowels. Can a different reading of anusvāra or even an arbitrary replacement ending restore the lower sequence? If the four fail together, including Haṃ, Brow and Crown cannot fix that. Keep Om rising and unchanged. This is exploratory mathematics after seeing the other tests.

The possibility matters because different readers can use a final hum, an opening toward the nose during the vowel or a more posterior closure. [Whitney, Sanskrit Grammar, sections 70–73](https://vishvasa.github.io/sanskrit/vyAkaraNam/whitney/06_Chapter_II_PRONUNCIATION/) discusses the variety of interpretations. [Simon Heather’s instruction](https://simonheather.co.uk/pages/articles/how_to_sound_bija_mantras.pdf#page=3) gives an “NG” cue and describes approximately equal open and closing portions for Laṃ. His description does not uniquely specify the position of closure. [Solé’s phonetic comparison](https://pubmed.ncbi.nlm.nih.gov/7651051/) motivates testing what happens if opening toward the nose starts before closure. No physiological claim from a teaching guide enters the calculation.

### Replacing a common trajectory

Use the [actual Studio exports](../export.mjs), 1,024 intervals and 128, 256 and 384 carrier intervals. Also check 2,048 and 4,096 time samples at the default resolution and the two alternate guides. All the lower four paths coincide from their modeled vowel landmark onward. The complex carriers can differ by a fixed phase there because the earlier motion differed. Rotate each whole signal by a constant so the phases align **at the first shared sample**. This leaves every power spectrum identical. Test the four assignments as a necessary condition. Also check the archived and delayed comparisons under their own aligned phases. The local rule has no common suffix, so use it as a positive control with the same operation at the vowel time.

Let `p_i` be the resulting Fourier vector up to the chosen cut, suppressing all later samples. Any identical post-cut carrier adds a vector `x` to every `p_i`. Allow **every** complex `x`, even choices that could change the earlier samples or violate the area or height limits. At each in-band frequency `j` let `q_ij = w_i (β − 1[j in T_i])` for positive comparison weights summing to one. If `Q_j = Σ_i q_ij > 0`, the minimum possible weighted deficit at this bin is

```
m_j = Σ_i q_ij |p_ij|² − |Σ_i q_ij p_ij|² / Q_j .
```

Complete the square to check. If `Σ m_j ≥ 0` then even this relaxation cannot give every member strictly more than share β in its own region. This bound also applies to **any identical complex addition to the four full aligned traces**, with no cut. Start with equal weights, β = 1/2. Tighter positive certificates may choose weights and β solely for the exclusion proof. A negative result for the deficit is inconclusive unless a valid example is exhibited. Test the identities by direct substitution, include the unmodified spectra, and check every witness with a separate implementation. Examine how far before the vowel the common ending can start. Report where there is insufficient margin. Enforce neither smoothness nor slower consonants on the replacement.

Where a strict certificate exists, also compute a conservative lower bound on how much *different* change would be needed. Allow arbitrary independent perturbations on top of a common edit, measured with the same norm as the Fourier vector. Bound the minimum necessary root mean square size relative to the original retained amplitude. State the limits of that metric and test the constants against explicit phases and solutions. Neither the answer nor the proof weights are parameters in a forward model.

### Vowel and closure checks

Separately compare physical reading proxies using Studio’s own classes for closing at lips, dental, retroflex, palatal and velar places. Compare held short and long open vowels, the same Studio motion law, and several common durations for each stage, including a half-pass nasal. Use all the same onset probes and the two sibilant readings. Keep the whole-pass scoring and three carrier resolutions. Include an overlapping opening of the nose as a sensitivity, never interpreted as a calibrated velar trajectory. Compare alternative final forms of the *same* syllable, without substituting them for published Sanskrit. These tests change the reading for everyone, never per target. Inspect the distribution and count successes before making any new claim about nasal timing.

## Results

**No shared ending can do this with the present openings.** This includes endings no human could produce. The exclusion is a property of the app's synthetic signal. It imposes no requirement on the movement of a real tongue or on the location of a sensation. A change starting earlier and continuing in a way that differs among gestures is still open.

### What happens if the hum changes?

[The reading experiment](../coda.mjs) uses the actual parser and motion functions. Compare written ṃ, explicit m, n, ṇ, ñ and ṅ after both a and ā. Use the parser clock and nine slot clocks. The latter use consonant weights ¼, ½ and 1, vowel weights 1 or 2, and a closing fraction of ⅓, ½ or ⅔. Each mark is at the middle of its slot. At the vowel mark assign the model’s nasal component 0, ¼, ½, ¾ or 1. The regular continuous trajectory interpolates between marks. These settings probe sensitivity to overlap, including extreme examples. They are neither IPA transcriptions of the teacher nor measured nasal aperture fractions. In particular a written ṅ here is an explicit velar control. Each setting is applied to La, Va, Ra, Ya, Ha and both sibilants with the same ending.

Of 600 settings, 350 have distinct sets of seven input trajectories as specified by the time, angle and radius marks to 12 decimal places. The written ṃ and m controls coincide. None of the distinct cases had five ordered power centroids at any resolution. At the Studio resolution of 256, at most two of five meet the full criterion. The best possible share of the weakest of the five is **18.58%**. Among all 350 settings even the least wide group has one excursion of at least 65.61%. The lower five already fail, so the whole six plus Om fail for either sibilant. The lower failures also rule out a complete fit to the alternate reading with Om at Brow. Its Om phase can be evaluated separately.

The following percentages use short a, no extra nasality on the vowel mark, a half-pass closure, consonant weight ½ and the Studio guide. They give the power in the proposed region of each sound.

| Closing place | La | Va | Ra | Ya | Ha |
|---|---:|---:|---:|---:|---:|
| Lips | 19.4 | 18.1 | 14.1 | 11.6 | 11.1 |
| Dental | 17.6 | 16.4 | 13.6 | 12.1 | 12.9 |
| Retroflex | 17.1 | 16.2 | 14.7 | 14.5 | 24.0 |
| Palatal | 17.4 | 17.5 | 17.0 | 21.9 | 24.7 |
| Velar | 18.6 | 20.5 | 21.9 | 34.1 | 2.8 |

Changing closure is capable of moving power appreciably. It moves several sounds together. These concrete checks change timing as well as motion and so are separate from the following bounds.

### Replacing the common ending, without a vocal model

Use N samples, with prefix indices 0 through c−1. Frequencies are in cycles per pass. Rotate by minus the phase at c−1 and minus half the phase increment from frequency f(c−1), namely `π f(c−1)/N`. If the next sample frequency is shared, the remaining half increment is common. Thus every continuous-phase replacement with the same height and area carries the same complex suffix. This holds even at a cut before the original vowel. Arbitrary identical additions to these aligned traces allow removals as well as additions.

For the direct inequality, the minimum equals `Σ_{i<k} q_ij q_kj |p_ij−p_kj|² / Q_j` at every frequency. This gives a separate implementation using distances. In the numerical checks normalization of the DFT is 1/N. At the original vowel cut (361 at N=1024) the four original suffixes already coincide, so the minimum is the same for an addition on the whole aligned signal and for replacing the common tail.

| Carrier intervals | Sum of minimum deficits, displayed bins | Smallest relative margin over nonzero opening lengths, continuously integrated frequencies | Minimum independent change, displayed band |
|---|---:|---:|---:|
| 128 | 0.005652 | 0.0001716 | 3.19% |
| 256 | 0.004871 | 0.0005877 | 2.60% |
| 384 | 0.006343 | 0.0012746 | 3.34% |

The first and last columns use the vowel cut and all use Studio’s original guide. Each strictly positive minimum contradicts simultaneous majority, regardless of peak or extent. The historical and cubic openings at the 256 grid have minima −0.02267 and −0.03065. This test alone does not exclude those two. As a positive check, leaving the four full local curves as they are gives majorities, and the minimum has the opposite sign.

**Earlier cuts.** In the native calculation 0 and 1 retained samples mean zero initial energy, so the four spectra would be identical. For 2 through 361, divide by the total retained energy across the four prefixes at that cut to avoid a misleading absolute tolerance at the quiet start. At every one of those 360 lengths, every carrier resolution and all three guides, the signed minimum is positive even after allowing any common complex addition. Cuts later than the vowel add the same prefix portion to all four. This leaves the distance formula unchanged.

**Frequency integration.** An independent calculation integrates every frequency between the exact region edges rather than summing at the native bins. For a band [l,r] the kernel at integer sample lag d equals

```
(r−l) sinc((r−l)d/N) exp(iπ(l+r)d/N) / N²
```

where `sinc(x)=sin(πx)/(πx)`. Sum the Gram matrices for each successive prefix and rotate them at the cut. At 256 the minimum at the original split is 0.00488134. Direct Simpson integration of the original complex sums in each region agreed within 5×10⁻¹² on the whole-pass Gram matrices. The integrated test also passed at 2,048 and 4,096 time intervals for span 256, through cuts 722 and 1,443. The continuous variable in this check is frequency. Time is still sampled.

**How much difference is necessary?** Stack the four original aligned Fourier vectors in p. Let H be block diagonal with frequency blocks `diag(q) − qqᵀ/Q`. A further independent perturbation e must give `(p+e)*H(p+e) ≤ 0` to remove this exclusion. For any positive u with `I+uH` positive definite, completing the square yields

```
‖e‖² ≥ ‖p‖² − p* (I+uH)⁻¹ p.
```

Choose u by bisection to improve this lower bound. Even without doing that, the triangle inequality applied to the linear term and the most negative eigenvalue give a bound of 2.53% of the original joint norm at the default resolution. The table reports the stronger ratio `‖e‖ / ‖p‖`. These are **necessary**, not sufficient, changes after allowing any common edit. They describe complex amplitudes and are not percentages of height or area.

### What if each sound adds a different amount?

The following extensions were worked out after the first positive deficit was found. In each test each sound can independently change the gain and phase of one shared waveform. A single gain and phase per sound leave its shape fixed.

Let `H_i` be diagonal with entries `β − 1[j in T_i]`, `p_i` the retained spectrum, `Xv` the common addition, and `g_i` any complex number. There are k sounds. If desired, require `|g_i|² ‖v‖² ≤ T`. Take `λ ≥ 0`, zero when no energy bound is imposed. Adding `λ(|g_i|² ‖v‖²−T)` to each deficit can only make success easier. Write

```
a_i = p_i* H_i p_i − λ T
W_i = H_i p_i
D = mean_i H_i
M = X* D X + λ I
```

For positive a_i, success for `p_i + g_i Xv` requires nonzero g_i. Divide the deficit by `|g_i|²` and complete the square in `1/g_i`. The result is `v* (X* H_i X + λ I) v < |W_i* Xv|² / a_i`. After summing, this is impossible when

```
diag(k a_i) − W* X M⁻¹ X* W
```

is positive semidefinite, where W has columns W_i. All positive tests have strict margin. A negative margin is simply inconclusive.

* **Replacement at the vowel.** Use prefix spectra only. X is the unitary time-to-frequency submatrix from the remaining samples to the displayed band. Take `T=(N−c)/N`, because each sample amplitude is the square root of an area bounded by one, and the input to X uses amplitudes divided by √N. Use λ=.001. The four-sound matrix has minimum eigenvalue 0.05565 at the default settings. Independent factorization of the full block matrix and the smaller frequency calculation agree. The margin stays positive across the three resolutions, guides and finer time runs. At 256 it is already positive for a replacement starting at 220/1024, during the release. It is inconclusive at 208/1024. This extension has no claim about every earlier start.
* **Addition to a whole signal.** Use all five original spectra, X=I, λ=0 and no limit on the size of the common vector. Even if its shape is freely chosen and each sound can apply a different complex multiple, at least one of the five has **less than 42.5%** in its assigned region on Studio’s guide. This holds at all three carrier resolutions. At β=.425 the smallest eigenvalue of the matrix normalized on both sides by `diag(k a_i)⁻¹ᐟ²` exceeds .0026 in the least favorable of those cases. Including either sixth sound cannot rescue the lower five. At β=.5 the exclusion also holds on all three guides with continuous frequency integration. This rules out one arbitrary additive template on the **encoded carrier**. It does not constrain nonlinear transformations of a real voice or an arbitrary independently changing gain at every instant.

### Reproduction

Run [suffix.py](suffix.py) after [export.mjs](../export.mjs). Run [coda.mjs](../coda.mjs) with the same Vite runner as the export. The outputs `suffix.json` and `coda.json` are generated in the external cache. The latter contains all marks’ condition keys and regional results. Position and area are computed before testing the target bands. [Reproduction sequence](REPRODUCE.md).
