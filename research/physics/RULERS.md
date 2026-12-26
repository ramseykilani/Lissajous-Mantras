# What can the acoustic ruler establish?

These exploratory controls in [rulers.py](rulers.py) extend [the isolated speech test](ISOLATED.md). A useful positive result survives a stricter test. **U lands between A and M much more often than I does.** Many unrelated syllables also make the five lower probes look like smaller sweeps when we use those syllables as the ruler. This limits the evidence for a unique Oṃ trajectory or a bodily location.

## Sources and comparison set

The [Sanskrit Reading Tutor](https://upasanayoga.org/SG-Tutor.htm) supplies individual pronunciation exercises by A. K. Aruna ([CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)). [Tito Dutta’s Oṃ](https://commons.wikimedia.org/wiki/File:Om.ogg) is a separate pronunciation example under CC0. The cache had 308 entries including the Commons alphabet exercises used elsewhere. One maṃ waveform appeared twice. Removing that duplicate left 307 distinct signals.

Aruna supplies Laṃ, Vaṃ, Raṃ, Yaṃ and Haṃ with 1, 10, 6, 9 and 3 examples, plus one each of Śaṃ, Ṣaṃ and Oṃ. Every “all five” check requires all five lower classes to pass within the same setting. It tests a necessary part of the hypothesis. The two sibilants are separate [Brow alternatives](../UPPER-SOURCES.md). Neither speaker has repeated Oṃ examples. Only Aruna supplies the other syllables. We have no sustained practice trials or measurements of felt location. Settings reuse the same recordings. Counts below measure sensitivity to analysis choices.

## Can a straight line predict U?

Each of 48 settings combines one Hann window (25, 40 or 60 ms), one edge rule (−20, −30 or −40 dB relative to peak, or 1–99% cumulative power) and one spectrum (log Mel, cepstrum, smoothed log linear or square root of normalized power). Cross these with short or long A, initial M from ma or final M from kam, tam, dam, gam and sam, and raw or standardized features. This makes 384 comparisons.

Average frames 4–12 for a vowel, 1–4 for initial M and 12–15 for final M, numbering from zero. Fit A and M from coordinatewise medians. Project a held exercise x onto the straight chord by `dot(x−A, M−A) / ‖M−A‖²`. Refit without the held exercise, including the per-feature scale where used. I always stays outside the fit. Take the median raw coordinate within each class, clip it to [0, 1], then test strict order between the held A and M medians. U has no mandatory midpoint.

| Data used to estimate scale when standardized | U between | I between | Both |
| --- | ---: | ---: | ---: |
| Training A, U, M | 259/384 | 51/384 | 33/384 |
| Training A and M only | 251/384 | 39/384 | 26/384 |

The primary 40 ms, −30 dB, log Mel, short A, initial M, unscaled comparison gives raw medians of 0.009, 0.792, 1.039 and 1.108 for A, U, M and I respectively. These teaching syllables show some order, with U often near M. They supply no fixed halfway point.

## Does projection create large jumps?

Project the 32 Aruna probe recordings onto both A–U and U–M, choosing the nearer point each frame. Each leg gets half the 0.025–0.975 range. Across 384 settings, the median fraction of frames within 0.00001 of a range limit was 32.3%. The median per-setting residual distance was 0.727 times the A–M distance. In a median 11.6% of frames the two distances differed by less than 5% of the smaller while their proposed positions differed by over 20% of the range. These thresholds describe ambiguity and never select a winning model.

The straight, clipped A–M projection obeys `|Δheight| ≤ 0.95 × ‖Δx‖ / ‖M−A‖` by Cauchy–Schwarz. Clipping can only reduce a difference. Across 196,608 adjacent comparisons, the straight projection jumped by more than 0.5 on 3,489 occasions. The two-leg projection did so 17,775 times. **9,262 of those jumps exceeded the straight projection’s upper bound.** The closest segment can switch abruptly. In the primary comparison the straight and two-leg projections jumped 9 and 57 times respectively across 512 steps. These jumps are properties of the coordinate map. Their size alone cannot identify a rapid physical gesture.

Across 1,152 projections using independent exercises for A, U and M (straight, equal legs and length-weighted legs), the recorded Oṃ finished higher than it began in 926. The median maximum drop from a previous point was 0.238. This checks what speech projection recovers. Studio’s rising motion stays fixed.

## Substitute another recording for Oṃ

Use the 17 chronological spectral frames of one exercise as a polyline. Project each lower probe to its nearest point and measure the fraction of the ruler’s arc length between the smallest and largest coordinates visited. Compare the five medians against the full ruler and a stricter 90% cutoff. Each recording sets its own full reference length by construction. Also compare **unprojected diameter**, the 90th percentile of pairwise frame distances, against the reference recording’s diameter. No height labels enter these tests.

| Ruler | All five under full span | All five under 90% | All five smaller in raw diameter |
| --- | ---: | ---: | ---: |
| Aruna Oṃ | 33/48 (68.8%) | 13/48 (27.1%) | 0/48 |
| 26 other recordings | 1,105/1,248 (88.5%) | 494/1,248 (39.6%) | 349/1,248 (28.0%) |
| Equal weight per control spelling | 89.2% | 42.6% | 25.6% |

The controls are taṃ, daṃ, saṃ, naṃ, kaṃ, maṃ and gaṃ. Each spelling separately exceeded Oṃ’s 68.8% rate for the full-span comparison. Choosing controls closest in active duration to Oṃ, averaging ties within a setting, gave 96.9%. That rule always included saṃ, tied with daṃ in eight settings. The narrower projected range therefore gives weak evidence for Oṃ as the distinctive ruler.

## Change the time grid and the edges

At each grid size, count settings out of 48 where every lower class has a smaller median than the specified Oṃ. End displacement uses the distance between mean spectra of the first and last quarters. Travel sums distances between adjacent frames. Middle diameter keeps the central half including its boundaries.

| Frames | Oṃ | Diameter | End displacement | Travel | Middle diameter |
| ---: | --- | ---: | ---: | ---: | ---: |
| 9 | Aruna | 0 | 0 | 0 | 0 |
| 17 | Aruna | 0 | 0 | 0 | 0 |
| 33 | Aruna | 0 | 0 | 3 | 0 |
| 65 | Aruna | 0 | 0 | 7 | 0 |
| 9 | Dutta | 0 | 0 | 1 | 12 |
| 17 | Dutta | 0 | 0 | 10 | 16 |
| 33 | Dutta | 0 | 0 | 24 | 18 |
| 65 | Dutta | 0 | 0 | 24 | 18 |

At 17 frames, even choosing one favorable example per lower class could never satisfy the diameter check. Śaṃ and Ṣaṃ each failed to be smaller in diameter than either Oṃ across all 192 settings. Travel changes with the number of samples, window overlap and the treatment of quiet portions.

With 40 ms windows and a −30 dB threshold, all 32 Aruna probe clips had one sustained run. Dutta’s had nine. His 1,240 ms interval shrank to 340 ms at −20 dB and 310 ms with cumulative power. Aruna’s corresponding Oṃ spans were 505, 455 and 350 ms. Dutta’s strongest contiguous run at −30 dB extended from 205 to 1,000 ms and carried 99.49% of summed frame power. At 17 frames, all Dutta travel and middle-diameter successes came from the −30 and −40 dB rules. Keeping just the strongest run for every clip left 7/36 travel and 16/36 middle successes. Neither Oṃ passed the all-five diameter check in those 36 comparisons. A long active interval can contain little change in spectral shape.

## Reproduce

From `research/physics` with the research dependencies and the [lessons cache](lessons.py) available, run `python rulers.py`. On a fresh setup, `python lessons.py` prepares the external pronunciation cache. The controls only read the local files. They verify 17-frame widths against [isolated.py](isolated.py) and the straight projection bound, then write derived values to `rulers.json` alongside `lessons.json` under `STUDIO_PHYSICS_DATA` or the system temporary directory’s `Studio-physics-20261224` folder.

The JSON contains per-setting `references`, `rulers`, `widths`, `edges` and a `summary`. Width columns follow `measures`, with medians ordered by `probes` then Dutta’s Oṃ and comparisons ordered by `readers`. Edge endpoints are 16 kHz sample indices. Ruler counts follow the three table columns. The analysis stores no new audio and changes no published path.
