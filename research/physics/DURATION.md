# How strict is the timing of Om?

## Plan fixed before mapping the complete timing grid

This follows the [equal-third calculation](DIRECT.md), [two estimated changes in spoken Om](ONSET.md) and the interactive plot. Test **every** one of Studio’s 1,024 distinct nonempty terminal sample masks and **every** one of the 63 whole-percent endpoint pairs crossing all seven Studio regions. Keep the same complete rising trajectory, amplitude, time and frequency units. Only the interval being analyzed changes. A result in the last part cannot count as a result for a whole pass or for a separate seed sound.

For each duration `d = k/1024` find whether both the area center and the majority of area are in Brow, and whether Brow has a majority of the retained power. Then ask if every bin within 1% of maximum power also lies there. Count uninterrupted ranges of durations giving an answer on full travel and for all 63 endpoint pairs together. Cross-check every verdict at 128, 256 and 384 carrier intervals. Report the strongest common timing statement and separately the original default. Keep even very short tails and verify the power on them independently. Also test the two common regular guides on full travel as a sensitivity.

## Check discretization

Replace the integer frequency samples by an integral of power over each exact band. Repeat the integral with two, four and eight times as many time samples on the **same duration grid**, with analytic continuous phase in the denser runs. Repeat the native leading-bin test at double time resolution. Report common timing with and without the extra tests. Compare independent FFTs on selected masks and the full set on the default trace. This cannot establish an anatomical time or validate an instructional cue. In particular the computed best durations may never be used as observed ones.

## What survives

Across **all 63 ranges**, Brow gets a majority of both area and retained power, with the area center in Brow, when the duration grid index runs from **263 through 375 of 1,024**. That is 113 consecutive choices, about **25.68–36.62%** of a pass. This statement survives all three carrier spacings and the continuous-frequency checks. Equal thirds lies inside. The margin is large enough for meaningful timing variation. At either estimate from the [spoken exercises](ONSET.md) the conclusion no longer holds for all ranges. Neither of those clips has a verified M annotation.

| Conditions required together | Full 0–100% | Every one of 63 | At least one of 63 |
|---|---:|---:|---:|
| Area and center only | 236–377 | 247–377 | 48–411 |
| Also majority at Studio 256 | 239–375 | 249–375 | 70–410 |
| All three carrier resolutions | 253–375 | 263–375 | 86–409 |
| Continuous-frequency majorities at all three resolutions with area and center | 247–377 | 257–377 | 50–410 |
| Require both sampled and integrated majorities | 253–375 | 263–375 | 86–409 |
| Also require all leading bins in Brow at both time resolutions | 255–268, 273–286, 305–336, 341–348 | 265–266, 286 | 101–365 |

Values are inclusive numbers of retained samples at base resolution, divided by 1,024 for duration. Each cell lists the complete passing set on this grid. The last column allows the pair to vary with duration. For each reported pass all conditions use the **same** endpoint pair. These are deterministic choices, with no sampling probabilities.

The stricter peak condition has a much smaller intersection. This is why the lab shows it separately. The 341-sample mask is the last 341/1024 of one pass. On the native time grid exactly one third includes these same samples. With more time samples the cut at exactly one third can admit additional samples over the 341/1024 cut. See [the direct check](DIRECT.md) for the exact-third result and 16× interpolation test. The stricter row here keeps the integer-frequency peak check and integrates **power** continuously.

### What is independent of the guide?

The timing result changes under both regular guides. Full travel gives 278–400 samples for the combined condition with seven equally spaced **centers** including both endpoints. With seven equal-width **bands**, no terminal segment of full travel can put more than half its area in band six. The final segment covers an interval ending at 1 with uniform area density. If it reaches band six it already includes all of band seven, which is equally wide. This exclusion holds for arbitrary durations. Neither guide changes a single sample of the trajectory.

### Integral and numerical checks

For sample voltage `z_j` of the analytic carrier, omitting the common 32 cycles per pass, the Fourier vector at frequency `f` is the sum of `z_j exp(−2πifj/N)/N` over the selected times. Integrate its squared magnitude on `[l,h]`. Each sample pair separated by `r` contributes its complex product times

`K(r) = (h−l) sinc((h−l)r/N) exp(iπ(l+h)r/N) / N²`,

with `sinc(x)=sin(πx)/(πx)`. When adding an earlier sample, take the real part of its cross terms with all later samples twice and its diagonal once. This allows a convolution and prefix sums in reverse order for every tail. Use this once on the exact region and once over the full retained band. This removes the need to select a frequency grid or interpolate peaks. It integrates the spectrum of a sampled signal. It does not remove the finite-duration cut.

[duration.py](duration.py) checks this against a direct sum for 23 samples and denser trapezoid quadrature for six masks per carrier scale on the full trace. With 128× padding the largest observed absolute integrated-power error on Studio was below 3 × 10⁻⁹. Time sampling used 1,024 trapezoidal phase samples and then 2,048, 4,096 and 8,192 samples using the analytic integral of the original frequency. The largest change from 4,096 to 8,192 among numerically eligible Studio cases was below 0.062 percentage points. Using the integer bins instead of the exact bands could change a share by **7.38 points** among those cases. Compare the original grid to an independent reverse sum and the ordinary FFT. The maximum fractional difference in checked rows was below 5 × 10⁻¹³. See [the summary](../results/coreSupplement.json) under `duration`. Index `341` always means the exact grid fraction 341/1024.
