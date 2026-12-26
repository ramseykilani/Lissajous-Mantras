# Is Om’s final hum local?

**Yes, under one independent timing assumption.** With equal A, U and M durations and the complete ascending Studio path, the final third has an area-weighted center at **87.5%**, exactly the existing Brow landmark. It has **60%** of its area and **63.59%** of its in-band carrier power in Brow. It continues through Crown. The **whole** pass has only **14.90%** in Brow and **6.24%** in Crown. These are different predictions.

Two experimental protocols specify a longer hum. Under both, the same final-phase test loses its Brow majority. Neither the coincidence at 87.5% nor the regional percentages locate an anatomical vibration or a sensation. I found no study measuring the sounded and felt trajectories of all seven positions under unprompted, otherwise matched conditions.

## Tests and sources

Exploratory extension to [the seven-position comparison](../SWEEPS.md). This plan follows review of published measurements, including their values and the ordering of means, and prior results on [contact ratios](BLENDS.md) and [the torso](TORSO.md). The alternatives below have independent motivations. They were identified with expected outcomes known. These are tests of specific interpretations, not a preregistered experiment.

1. **Measurement audit.** Check whether instrumented studies of seed practice, whole Om and controlled utterances isolate each sound and sample multiple positions over time, including the lower body. Determine whether the intended locations are encoded in the experimental instructions or analysis. Test identifiability even if we grant a linear response and noiseless observation.
2. **Endpoint-independent halfway prediction.** Measure U's location relative to A and M on four common monotone scales, using the published low-frequency peaks for A, U and M and second peaks as a control. Test exact midpoint consistency, including uncertainty on the first comparison. M's reported nasal resonance may have a different physical origin from a vowel formant. Check how this caveat affects the interpretation.
3. **External site check.** In a different sample, use the change in two head-to-throat ratios between oral and nasal sets. Keep the habitual, resonant and strained conditions separate. Test if both head sites respond alike. Use rounding sensitivity and keep any lack of precision from the missing within-speaker records explicit.
4. **How much of the final hum falls in Brow or Crown?** Compare the final portions of Studio's unchanged ascending path, retaining its amplitude and phase and its full time base. Use the externally specified M duration fractions 2/3, 5/11 and 1/3 and a half-pass comparison. Count full, bottom-to-top thirds and seven-region paths separately across the same 4,656 endpoint choices. Compare area-weighted occupancy with Fourier power on the 256-interval grid. Require >50% and all bins within 1% of the maximum in the same region for a localized spectrum. Repeat with 128 and 384 intervals. Compare a hard cut with onset smoothing and a Hann taper to reveal sensitivity to the act of cutting. Check numerical convergence and preserve the distinction between the final portion, the M label and the whole pass. A tail-only result cannot count as a whole-pass success.

Run [direct.py](direct.py) after the Studio numerical export. Aggregate results go to `direct.json` in the external research cache.

## Why time within Om matters

Use Studio's fixed `h(t) = a + (b−a)(1−cos πt)/2`, with `0 ≤ a < b ≤ 1`. The filled area is `sin πt`. Since `dh/dt = π(b−a)sin(πt)/2`, integrating the area over elapsed time gives equal weight to equal height intervals. Restricting analysis to `t ≥ c` simply restricts that uniform distribution to `[q,b]`, where `q = h(c)`. Each region's share is the length of its intersection with this interval divided by `b−q`.

At `c = 2/3` the lower limit is `q = (a+3b)/4`. The mean and median are both `(a+7b)/8`. Full travel gives `[.75,1]` and center `.875`. The first two thirds have separate area centers at .125 and .500. Only the last of the three centers coincides exactly with a Studio marker. The M label itself remains at .975 on full travel and disappearance at 1.

For **every** sweep entering both Root and Crown, `a < .09` and `b > .9375`. Consequently `q < .7725` and the entire Brow region of [.7875,.9375) lies in the final third. The center falls strictly between .8203125 and .88625. The area in Brow is exactly `.15 / ((b−a)/4) = .60/(b−a)`, between 60% and 70.80%. The two seven-crossing whole-percent pairs with exact center .875 are 0–100% and 7–99%. Many continuous pairs give the same center. Selecting endpoints on that basis would be calibration.

**Duration bounds.** Let `d = 1−c`, the duration of the final portion as a fraction of a pass. Its remaining fraction of height `x` is `(1−cos πd)/2`. Let `l=.7875` and `r=.9375`. A majority in Brow requires both `q > b−2(r−l)` and `q < 2r−b`. These follow by intersecting `[q,b]` with `[l,r]`, first for `q ≤ l`, then for `q > l`. Equivalently,

```
2(b−r)/(b−a) < x < 2(r−l)/(b−a).
```

Taking the largest lower bound and smallest upper bound gives the common interior `2(1−r)/(1−.09) < x < 2(r−l)`. Thus a duration strictly between **24.17% and 36.90%** (rounded limits) guarantees majority area for every such sweep. These are consequences of the chosen regions and motion. They supply no reason to choose a duration.

### Competing timings and a numerical check

The starts use external cues transferred onto the same normalized time axis. We make no change to Studio's movement, its label positions or its original carrier.

- [Kalyani et al., 2011, procedure](https://pmc.ncbi.nlm.nih.gov/articles/PMC3099099/) trained twelve people lying down to voice O for five seconds and M for ten. [A later EEG protocol](https://www.panafrican-med-journal.com/content/article/49/76/pdf/76.pdf#page=4) used explicit cues at those times. The length of inspiration and rest stays outside a pass.
- [Pattanayak, Belur and Ilavarasu, 2025, methods](https://jcdr.net/article_fulltext.asp?id=21111) used three, three and five seconds for the individual stages of slow Omkar. The three-second analysis window is separate.
- [Jaideva Singh’s commentary on verse 42, pp. 40–41](https://lakshminarayanlenasia.com/articles/Vijnanabhairava.pdf#page=73) allows one mora each for A, U and M. Its own placement instructions include the navel, heart and mouth or palate, with subtler stages afterward. The full sweep with equal thirds borrows only this timing. It does not establish that the full sweep follows that teaching.
- Half a pass is an intermediate control. [The “Pronouncing Om” section in this practice guide](https://www.symb-ol.org/app/download/25220234/Bija%2BMantras-11-25.pdf) gives one, two and three units, again leaving half for M. No assumption that a spelling specifies its own timing.

In the main computation set sample amplitudes before the cut to zero, using all samples with `k/1024 ≥ c` for `k=0…1023`. Preserve the original phase integration over all 1,024 intervals. Keep the original frequencies in cycles per **whole** pass. Apply the existing 256-interval transform and compare power within its displayed band. Columns four and five report two different ways to measure what lies in Brow.

| M fraction | Height at cut | Area center | Brow area | Brow power | Crown power | Highest bin | Brow peak and majority among 63 seven-region pairs |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2/3 | 25.00% | 62.50% | 20.00% | 19.86% | 8.31% | 31.25% | 0 |
| 1/2 | 50.00% | 75.00% | 30.00% | 29.86% | 12.49% | 56.64% | 0 |
| 5/11 | 57.12% | 78.56% | 34.98% | 34.94% | 14.62% | 63.67% | 0 |
| 1/3 | 75.00% | 87.50% | 60.00% | 63.59% | 25.05% | 80.86% | 42 |

All columns except the final one use full travel. No seven-region pair passes that strict test for Crown in these rows. Among 1,156 bottom-to-top-thirds pairs, 271 pass the final-third Brow test. Among **all** 4,656 placements, including small motions already near the top, 1,033 pass for Brow and 146 for Crown. Those counts describe a grid of settings, never frequencies of experience.

### What challenges the match

- **Readings kept together.** Apply the same [interpretive constraints](../UPPER-SOURCES.md) to the final third. Of the 311 pairs matching Navel, Heart and mouth, 45 give a Brow majority by power, only **2** also put all near-maximum bins there and none enters Crown. The comparable 80 Navel, Throat and Crown pairs give **76** joint Brow matches, each with M in Crown. The latter combination uses the equal-thirds assumption as a sensitivity check.
- **Time, area and guides.** Only 43.24% of *elapsed* final-third time lies in Brow on full travel, with 48.26% in Crown. Equal-width bands on the same motion give 41.15% power in band six and 57.61% in band seven. Evenly spaced endpoint markers give 63.79% in region six. Holding the motion fixed matters here.
- **All three thirds.** In the Studio guide the first third has 60.55% of its power in Sacral and 36.00% in Root. The middle third has 37.75% in Heart and 34.70% in Navel. They do not all concentrate in the regions of the corresponding A/U/M labels.
- **The join.** Cutting a nonzero signal introduces leakage. A cosine attack rising over the first 5% of the retained window puts 65.67% of the full-range final-third power in Brow. A conventional symmetric Hann amplitude window gives 63.17%. For the much longer 5/11 hum, a Hann window puts 73.34% there, compared with only 34.94% with the original amplitude. Tapering deliberately suppresses the ends and can manufacture an apparently good match.
- **Numerical stability.** On 128, 256 and 384 carrier intervals, all 63 seven-region pairs retain a majority of final-third Brow power. The stricter peak-plus-power check succeeds for 61, 42 and 27 pairs respectively with the original gate. Across these grids, repeating with 2,048 samples and 16× frequency interpolation, **24/63** pass every variant. Full travel misses at least one variant. A short attack gives 37/63 including full travel. Changing temporal resolution alone moves shares by up to 0.16 percentage points. Frequency interpolation also changes the weighting of boundary bins, moving them by up to 4.31 points across the timing and taper tests.
- **Independent checks.** A closed sum for sampled cosine phase and direct inner products at every fourth frequency agree with the FFT to within 1.4 × 10⁻¹⁵ in raw power across two endpoint pairs. With the gate off, the normalized spectrum agrees with Studio to 5.7 × 10⁻¹⁵. Numerical integration on 32,768 midpoints checks the analytic occupancy and center on all 63 seven-region settings for all four durations.

## Does an observed Om spectrum independently put U halfway?

Studio predicts U halfway between A and M for *every* rising choice of limits. A candidate scalar readout should be tested before adjusting those limits.

[Sundberg's review, pp. 41–44](https://www.speech.kth.se/qpsr/1991/1991_32_1_037-051.pdf#page=6) discusses Kirikae's accelerometer studies. With vowels at a fixed fundamental, /u/ and /i/ gave stronger vibrations at several facial locations than /a/. Low first formants were suggested as a possible link through tract pressure. This gives an independent motivation for testing one low peak. It also gives a warning about specificity, since /i/ behaved similarly. The larynx and sternum did not exhibit the same degree of vowel dependence.

Take the published [Omkar measurements, Tables 2–4](https://www.jcdr.net/articles/PDF/21111/77365_CE%5BRa1%5D_F%28IS%29_QC%28PS_SS%29_PF1%28AB_IS%29_redo_PFA%28IS%29_PB%28AB_IS%29_PN%28IS%29.pdf#page=3). Use the reported first formant for A and U and, *conditionally*, the first nasal resonance for M. These are three steady-segment summaries. Vocal pitch is a separate quantity. The paper sometimes conflates formants and harmonics in prose. Its tables explicitly label F1/F2 as formants and N1/N2 as nasal formants. [Nasal stops have a different resonance and antiresonance structure](https://www.mq.edu.au/faculty-of-medicine-health-and-human-sciences/departments-and-schools/school-of-linguistics-and-human-communication/our-research/phonetics-and-phonology/speech/acoustics/speech-acoustics/nasal-stops). M's N1 cannot be assumed to trace the same physical mode as F1. An apparent match from that substitution requires independent confirmation.

For any transformation `s`, compute `z = (s(U)−s(A))/(s(M)−s(A))` using the group means in hertz. This removes any affine calibration. Compare hertz, log frequency, [ERB rate](https://doi.org/10.1121/10.0035476) under `21.4 log₁₀(1+.00437 f)`, and reciprocal frequency. The last is proportional to the length of an [ideal quarter-wave resonator](https://www.principlesofvoiceproduction.org/chapters/06/topics/sound-propagation-and-resonance-in-tubes/the-quarter-wave-resonance-tube). A changing branched vocal tract would depart from that idealization. The reported frequencies are airborne measurements and no actual lengths are inferred.

| U position from A to M | Hz | log Hz | ERB rate | 1/Hz | Hz uncertainty range |
|---|---:|---:|---:|---:|---:|
| Women before training | 91.0% | 88.0% | 89.0% | 84.5% | 76.9–107.0% |
| Women after | 66.9% | 56.7% | 60.3% | 46.0% | 56.6–77.5% |
| Men before | 49.7% | 33.3% | 40.3% | 19.3% | 42.1–56.7% |
| Men after | 49.2% | 32.5% | 39.8% | 18.4% | 42.6–55.3% |

All four first-peak means put U between A and M. The two men's rows come close to halfway on a linear scale. The same rule misses in both women's rows. The second-peak control places U outside the interval in every case. The first-resonance comparison alone cannot identify a perceived trajectory. In particular, men’s reported N1 means of 134 and 125 Hz are close to the group pitches measured for A and U. No M pitch is supplied for a cross-check.

**Uncertainty.** There are 48 people in each group, measured twice. Use the reported SDs and Student quantile with 47 degrees of freedom, allocating .05 across the 12 two-sided first-peak intervals by Bonferroni. Allow an extra .005 Hz for rounding of means and SDs. Evaluate all eight corners for each triplet. The denominator never crosses zero, and the quotient is monotone in one argument at a time when the others are fixed. Under the usual one-mean t assumptions the simultaneous box is conservative for arbitrary dependence. No candidate scale's midpoint is compatible with all four triplets in this box. For the women's first row even the lowest lower limit is above 62.9%. This describes transformations of *means*. Person-level trajectories, individual nonlinear transformations, systematic measurement errors, missing records and cohort selection are outside the calculation.

There is also a descriptive contradiction for **every strictly monotone scalar transformation of these reported means**. In women both endpoint frequencies move down from before to after training while U moves up. The midpoint of two transformed endpoints moving together must move with them. The sign of U's change is uncertain, so this observation alone cannot exclude a nonlinear transformation of the population means.

## What measured vibration does support

[Gigi Lo's 2008 Hong Kong undergraduate dissertation, pp. 12–19, Table 2](https://fileserver-az.core.ac.uk/download/pdf/37949628.pdf#page=19) reported mean RMS detector voltages for 36 Cantonese speakers at the forehead, nasal bridge and thyroid cartilage. Nasal stimuli included /m/, /ma/, /mi/ and a sentence. Comparison stimuli included /pa/, /pi/ and an oral sentence. Each condition pooled different sounds. Participants produced habitual voice and, after training, resonant and strained voice.

For head site S and thyroid site T compute `20 log₁₀[(S_nasal/T_nasal)/(S_oral/T_oral)]` using the tabulated group means. Fixed detector gains cancel. This calculation differs from averaging individual log ratios. The table and a nearby figure use different voltage unit labels, which also cancel if each detector has one stable scale.

| Phonation | Forehead vs thyroid | Nasal bridge vs thyroid | Nasal bridge vs forehead |
|---|---:|---:|---:|
| Habitual | +0.42 dB | +2.43 dB | +2.01 dB |
| Resonant | −0.01 dB | +2.59 dB | +2.60 dB |
| Strained | +0.56 dB | +2.40 dB | +1.83 dB |

Tested every combination of ±.005 in the six tabulated means per condition. All nasal bridge versus thyroid changes exceed 2.35 dB under rounding alone. For resonant voice the forehead versus thyroid change ranges from −.059 to +.029 dB. These ranges reflect rounding only. Unknown within-speaker covariance and pooled stimulus composition preclude precise individual-level comparisons. The nasal bridge and forehead are different sensors of speech. A head-to-throat rise need not mean that sensation continues to the top of the head. See [the contact recordings](REPLICATION.md) for independently located pickups and different stimuli.

## Which studies could actually test all seven?

This targeted search on 26 December 2026 included English, Hindi and Japanese terms for chanting, bīja, bodily sensation, vibration measurement, phonation, accelerometry, thermography, MRI and laser vibrometry, plus dissertations, referenced studies and public data. This is a source audit, not an exhaustive systematic review.

| Source | What was observed | What remains unresolved |
|---|---|---|
| [Veerabrahmachar et al., Nada Yoga crossover study, pp. 12–15](https://iumab.club/assets/files/papers/Yoga/2023-Immediate-Effect-of-Nada-Yoga-Meditation-on.pdf#page=4) | Fifteen people. The instructor voiced the five lower seeds and Om at Brow, with a fork alone at Crown. Locations, colors and fork frequencies were prescribed. Fingertip images before and after the session were mapped to regions. | The readings use an assignment of finger sectors to chakras. The experiment provides no per-syllable trajectory and cannot identify which sound changed which location. |
| [Shukla and Shukla, 2022](https://jaims.in/jaims/article/download/1953/2256?inline=1) | Forty-eight participants in a guided seed practice, with pre/post systemic measurements. | Instructions direct attention. Systemic measures give no vertical coordinates. |
| [Kalyani et al.](https://pubmed.ncbi.nlm.nih.gov/21654968/) and the [EEG protocol](https://www.panafrican-med-journal.com/content/article/49/76/pdf/76.pdf#page=4) | Brain responses during a defined O–M task or adjacent rest, with a post-task question about vibration in the fMRI study. | Neither protocol recorded trajectories of felt sensation on seven body sites. |
| [Heisnam Jina Devi et al., pp. 156–162](https://vedpuran.files.wordpress.com/2021/03/spectral_analysis_om.pdf#page=3) | Selected microphone examples show O transitioning to M. | O–M is a distinct realization. A microphone alone cannot measure torso motion or internal sensation. |
| [Chen et al.](https://pubmed.ncbi.nlm.nih.gov/24629644/), [Audibert and Amelot](https://www.isca-archive.org/interspeech_2011/audibert11_interspeech.pdf), [the torso studies](TORSO.md) | Acceleration of the face, neck and other sites in vowels and nasal sounds. | The first includes /a i u m/ in 12 people. The second calibrated gains using sustained /a/ and /m/. Neither establishes whole-body positions from those same anchors. |
| [Sattyananda, exploratory preprint](https://sattyananda.com/media/research/papers/experiment-1-chakra-bija-cymatics-analytical-record-v3.pdf) | Rotational symmetry in water during playback of six sounds. | Angular harmonics in a container do not measure vertical motion in the body. |

**Even a perfect pre/post detector would leave the attribution problem open.** Grant a nonzero common six-sound exposure vector per session and an additive response for each of seven sites. Fifteen repeats of the same combined schedule supply rank one in the six sound columns. At most seven of 42 response dimensions are identifiable. With equal counts, a table assigning each sound a different site and one cyclically permuting all those sounds give exactly the same change at every site. The rest arm cannot add an independent sound exposure. Other session activities add further ambiguity.

A decisive comparison would record timing and vibration simultaneously over multiple positions including the lower body during separate voiced repetitions and matched controls. It should keep independent accounts of sensation, breathing and microphone spectra distinct. Agreement with an external temporal cue alone cannot establish bodily location. No personal responses or recordings belong in this repository.
