# Could one common phase identify the local regions?

**Studio cannot give all five lower seeds simultaneous majorities by changing one shared amplitude envelope.** This remains true if the envelope is allowed to pick any nonnegative gain at every sample. The complete seven-position hypothesis still needs a different account of the local paths. [Results](#results) · [Proof](#why-the-spectral-bound-covers-every-nonnegative-envelope) · [Reproduce](#reproduce)

## Plan before scoring the shared cuts

The [Om tail result](DIRECT.md) motivates a new conditional question. Perhaps the consonant or its release is more distinctive than the whole syllable. This exploration follows earlier results on the [whole pass](../SWEEPS.md), [fixed suffix](PREFIX.md), [measured carryover](CARRY.md) and the known associations. A window that fits after a search only demonstrates capacity. No window is selected for Studio.

* Use the seven exported short-a spellings. Score the five ordinary regions together and then include Brow via either Śaṃ or Ṣaṃ. Om remains the complete rising reference crossing to Crown. As an extra check require Om to meet one of the upper regions during the very same cut, reporting Brow and Crown separately. A teaching without an audible seventh seed cannot have seven independent narrow maxima.
* Compare Studio, the calibrated historical equations, the answer-aware cubic timing example, the empirical fading example and the local rule as positive control. Keep every height and oscillator phase intact. Use one common start and stop in normalized time for all sounds. Set the amplitude to zero outside the chosen interval. Do not rescale time or reassign frequencies.
* Enumerate all 524,800 nonempty contiguous intervals `[start,stop)` on the 1,024-point time grid. Use 256 carrier intervals first and 128 and 384 as sensitivities. The first interval by itself contains only silence. Require positive area in every tested sound and flag even tiny retained fractions. Check the whole duration, first and last halves, each third, and all starts from zero separately. [Simon Heather, pp. 1–2](https://collegeofsoundhealing.co.uk/download.php?file=bija_mantras.pdf#page=1) gives roughly equal time to LA and the nasal ending in LANG and extends the timing to the other seeds. Applying his timing to the exported short-a paths and isolating the parts for scoring are extrapolations. Three equal phases are an Om-inspired timing control.
* Count cases with more than half of retained-band power in the intended region and every bin within 1% of the maximum there. Then check whether the retained piece of each short movement has smaller span than full Om. Also report a majority alone, peak alone, and the largest worst-case target power. Count successes retaining at least 25%, 50%, 75% and 90% of each sound's original time-domain energy. For surviving cuts report the maximum common retention and sensitivity across carrier grids. Compute the in-band fraction of the gated signal separately. Discarding a part of the motion cannot establish a positive result for the original whole pass.
* Compare equal bands and evenly spaced markers. Repeat on a coarser endpoint grid with a short cosine attack and release, and a symmetric Hann window. Recompute shared successes under finer spectral sampling. Check selected windows against Studio's original phase and a separate masked Fourier transform. Inspect the contribution of onset versus ending and test movement occupancy independently.
* For elapsed time in a target, and again for filled area there, let each instant receive an arbitrary common nonnegative weight. Use a linear optimization bound with a checked dual certificate to ask whether simultaneous majorities are possible. This relaxation includes non-contiguous intervals and energy tapers. Such occupancy bounds do not constrain coherent Fourier power without additional assumptions.

Only mathematical coordinates are at issue. The aim is to test whether a shared gate can help before looking for any evidence of selective attention to a particular phase. No physical or interoceptive measurement comes from conditioning the drawing.

## Results

**A single amplitude envelope cannot rescue Studio.** Even with arbitrary gain at each of the 1,024 samples, at least one of Laṃ, Vaṃ, Raṃ, Yaṃ and Haṃ has less than 46.3% of its in-band power in its proposed region at 256 carrier intervals. This rules out a simultaneous majority even before checking a peak, the extent of each sweep, or either upper position. The matrix test below is stronger than a search through a finite menu of cuts.

**No common cut produced the full set.** We evaluated 23,863,635 combinations of model, guide, carrier resolution and cut. None passed the first five and either voiced sixth (Śaṃ or Ṣaṃ). None passed the first five and also gave Om a unique maximum and majority at Brow or Crown **on that same cut**. The latter is an extra timing test. A complete rising Om can still have a distinct final phase. A silent endpoint receives no Fourier score.

For the primary Studio guide and 256 carrier intervals each row uses the same 524,799 non-silent rectangular windows. “Peak” requires all near-maxima in the assigned region for each of the five voices. “Joint” also requires a majority and a smaller excursion than full Om. The share column maximizes the weakest voice's in-band fraction in its intended region, regardless of peak. Energy is the largest minimum fraction of **original time-domain energy** retained by a joint success.

| Motion | Most joint hits at once | All five peaks | All five majorities | All five joint | Best weakest share | Best energy |
|---|---:|---:|---:|---:|---:|---:|
| Studio | 2 | 0 | 0 | 0 | 18.58% | — |
| Historical | 4 | 1,331 | 0 | 0 | 37.09% | — |
| Cubic | 5 | 118,046 | 36,249 | 35,685 | 93.32% | 13.55% |
| Fading | 3 | 0 | 0 | 0 | 33.96% | — |
| Local | 5 | 330,858 | 324,900 | 321,556 | 96.53% | 100% |

* **Where a peak misleads.** Historical can recover five peaks by cutting. Its weakest target share still never exceeds 37.10% on the primary grid. Changing the guide to equal bands lets it clear all five tests in 1,936 windows, always retaining at most 11.91% in the weakest syllable. That same change eliminates all five-way successes for Cubic and Local on this grid.
* **What the timing controls say.** The first half gives 0, 1, 2, 1 and 5 joint hits respectively in table order. The last half gives 0, 0, 0, 0 and 5. The first third gives 0, 2, 5, 1 and 3. Cubic’s first third retains only 10.47% in its weakest syllable. Its best-retaining primary success uses `[0,375)` of 1,024 samples. At least 95% of each gated signal's remaining energy stays in-band for this cut. Most of the original energy is removed by gating itself.
* **Sensitivity.** At 128, 256 and 384 carrier intervals Studio, Historical and Fading never pass more than 2, 4 and 3 of the five respectively on Studio’s guide, including both tapered families. A 5% raised-cosine fade at each end and a full Hann taper leave Cubic at best 13.29% and 4.64% energy on the primary grid. Across all three resolutions, 31,902 rectangular cuts pass for Cubic with best retention 13.26% at `[0,372)`. Local passes 300,992 rectangular cuts across those grids including the whole pass.
* **Finer frequency sampling.** We retested 34 of the common successes per surviving model and taper at 16 times the spectral density, including a window of greatest retention. Of the rectangular sample, 25 Cubic and 30 Local windows still pass at all three resolutions. Local keeps the whole pass. For Cubic the best energy in this subsample is 7.96%. This is a sampled check, so 7.96% need not be the best attainable.
* **Counting.** Five motions × three resolutions × (three guides × 524,799 rectangles + two tapers × 8,256 windows) gives the count above. The tapers use Studio’s guide with endpoints every eight samples. Different cuts overlap substantially. These counts describe capacity on this grid and have no interpretation as independent trials. Direct masked Fourier checks of selected cuts agree with the cumulative complex sums to within 1.1 × 10⁻¹³ in normalized bin power.

## Arbitrary time and area weights

For each voice i and time t let Hᵢₜ equal 1 inside its target and 0 elsewhere. For any common nonnegative time weights aₜ, the fraction in a target is Σ aₜ wᵢₜ Hᵢₜ / Σ aₜ wᵢₜ. For time use w = 1 and for area use the ungated oval area. Endpoints of zero area are omitted. The same formula handles an amplitude taper by using its square as a weight.

For any positive mixing of the voice totals, the minimum individual fraction cannot exceed the aggregate fraction, and that in turn cannot exceed the greatest aggregate fraction at any single time. This remains true for a nonnegative mix with at least one positive coefficient. The script minimizes the latter bound by linear programming and checks an attainable lower bound from a time distribution. Estimates below are rounded percentages of the best weakest coverage.

| Model | Time, five | Area, five | Time, with Śaṃ | Area, with Śaṃ | Time, with Ṣaṃ | Area, with Ṣaṃ |
|---|---:|---:|---:|---:|---:|---:|
| Studio | 25.00 | 27.99 | 25.00 | 26.00 | 25.00 | 25.67 |
| Historical | 50.00 | 56.96 | 50.00 | 54.17 | 33.33 | 33.81 |
| Cubic | 100 | 100 | 50.00 | 35.46 | 50.00 | 35.64 |
| Fading | 50.00 | 46.91 | 33.33 | 34.55 | 33.33 | 33.81 |
| Local | 100 | 100 | 0 | 0 | 0 | 0 |

Studio, Historical and Cubic have identical height and area across the first four voices from sample 361 onward. Fading reaches the same point at sample 743. For Local, Śaṃ shares Yaṃ’s complete path and Ṣaṃ shares Raṃ’s. These pairs cannot have distinct majority regions under any common gate because their spectra are identical. The time and area calculations alone say nothing conclusive about coherent Fourier interference.

## Why the spectral bound covers every nonnegative envelope

We added this certificate after seeing the rectangular results. It answers a stronger question than any count of tested cuts. Each seed has its own simulated complex waveform zᵢ on the same 1,024 samples. Normalize each to unit energy. The common gate aₜ may select disjoint samples, switch instantly, or give some instants unbounded gain. It must be real, nonnegative and the same for every seed. A negative gain would alter phase.

1. Drop sample zero, which is silent for every sound. Pick positive multipliers pᵢ, set gₜ² = Σ pᵢ |zᵢₜ|² and uᵢₜ = √pᵢ zᵢₜ / gₜ. For the Cubic extension use gₜ² = Σ |zᵢₜ|² instead. In either case xₜ = gₜ aₜ is nonnegative and uᵢₜ xₜ = √pᵢ zᵢₜ aₜ.
2. Form real symmetric matrices P and B. Their quadratic forms give the summed target power and summed retained-band power respectively for the rows uᵢ x. For each row take the inverse discrete Fourier transform K of its binary mask. Its contribution at t,s is Re(conj(uᵢₜ) uᵢₛ K[t−s]). B uses the full mask from 32 through 32+b. P uses the part assigned to this seed. Upward ties agree with [the shared scorer](scoring.py).
3. If every defined target share were at least r, then xᵀ(P−rB)x ≥ 0. Find a symmetric, entrywise nonnegative matrix W for which D = rB−P−W is positive definite. Then xᵀWx ≥ 0 and xᵀDx > 0 for every nonzero gate on audible samples, contradicting that inequality. A zero denominator disqualifies the corresponding hit.
4. Recompute with 16 times the spectral density and with an exact band integral over normalized frequencies [l,h]. At lag d the integral kernel is (h−l) sinc((h−l)d) exp(iπ(h+l)d), with sinc(x) = sin(πx)/(πx). This integrates the power spectrum of the same sampled signal. The number of time samples stays fixed.

For Studio, p = (1,1,1,1,1) and r = 0.5 work for the Studio guide, equal bands and evenly spaced centers. For the Studio guide a second p = (1,1,1.25,1.5,1) gives the stronger upper bounds below. Each row holds for all three spectral samplings.

| Carrier intervals b | At least one of the five is below | Entries of W, zero elsewhere |
|---:|---:|---|
| 128 | 45.3% | 0.00002 off diagonal |
| 256 | 46.3% | 0.00002 off diagonal |
| 384 | 48.5% | 0.0075 at absolute lag 1 and 0.00375 at lag 2, without wrap |

**With either sixth seed**, the Fading and Cubic comparisons also fail under every common nonnegative gate on the Studio guide, at each carrier setting and each spectral sampling. Fading uses all six equal multipliers and the same W. Cubic uses the positive multipliers and nonnegative lag coefficients listed in `CUBIC_PROOF` in [windows.py](windows.py). We searched for those coefficients after seeing the targets. They combine inequalities in a falsification test and never change any signal. To search independently, keep the time scaling g fixed, form the matrix as a linear function of the multipliers and a few lag coefficients, and require a positive quadratic form on trial vectors. After each linear optimization add eigenvectors of the most negative modes as new constraints. The final verification needs only the proposed coefficients.

**Checks.** The script factors the symmetric part of D minus 10⁻⁸ times the identity by Cholesky decomposition. The maximum absolute residual row sum was under 10⁻¹⁵ over 72 checks, well inside the shift. Direct transforms of three test vectors per case, including a signed vector, agree with the quadratic forms to within 10⁻¹⁵. For exact frequency integrals the independent check integrates the autocorrelation series. The uncut Local positive control has a 78.17% minimum share for the first five and gives the opposite sign as expected. A [separate JavaScript implementation](../envelope.mjs) uses real sine and cosine sums and a separate Cholesky factorization with reverse-order inner sums for Studio's native grids.

These are numerical certificates with a checked margin in floating-point arithmetic. They do not give interval-arithmetic guarantees. They concern only the exported time samples, fixed phase laws, guide partitions and the criteria above. They leave open different motions, changes to phase, voice-specific timing, different score definitions, finer **time** sampling, and what practitioners feel. No body frequencies or measured acoustic resonances enter the proof.

## Energy a winning envelope could retain

For the comparisons where a strict spectral obstruction is unavailable or impossible, we asked a second question. Even when allowed a different gain at each sample, could the common envelope leave most of the movement intact? Scale its maximum to one. This leaves the frequency shares unchanged. The following bounds apply to **any** such amplitude gate, including discontinuous gates, with a simultaneous majority on the indicated Studio grid. The numbers conservatively round upward to whole percent. They do not assert that a successful gate exists.

| Motion and group | 128 | 256 | 384 |
|---|---:|---:|---:|
| Historical, first five | 53% | 54% | 54% |
| Cubic, first five | 58% | 58% | 58% |
| Fading, first five | 15% | 13% | 16% |
| Historical, with Śaṃ | 16% | 18% | 19% |
| Historical, with Ṣaṃ | 5% | 5% | 5% |

Each percentage bounds the retained time-domain energy of the **weakest** syllable. In particular, a claim of a historical six-way rescue with at least one quarter of every syllable's original energy is impossible under these assumptions.

Here is the derivation. Use the weighted g above and set e = g² / Σ g². Let Q = 2P − B, and take a nonnegative diagonal d such that R = diag(d) − Q is positive semidefinite. The script checks this by Cholesky factorization with a 10⁻⁸ shift. Write a for a candidate gate in [0,1]. Its weakest retained fraction ρ cannot exceed Σ eₜ aₜ². Simultaneous majorities imply (√e a)ᵀ Q (√e a) ≥ 0, where √e a means elementwise multiplication.

For any λ ≥ 0 set C = λ diag(√e) R diag(√e) and m = e (1 + λd). Adding the nonnegative quadratic inequality and using aₜ² ≤ aₜ gives

    ρ ≤ mᵀa − aᵀCa
      ≤ bᵀCb + Σ max(0, mₜ − 2(Cb)ₜ).

The last line uses (a−b)ᵀC(a−b) ≥ 0 and holds for **every** b. The script uses a box-constrained optimizer to find a useful b, then evaluates the bound directly. It needs no claim of global convergence. The two-level diagonal, multipliers and positive mixtures in `retention_bounds` were chosen after exploring bounds. They are proof parameters only.

## How a fitted answer can fool the score

An adversarial negative control makes the risk concrete. We let an optimizer see the six intended locations and optimize one nonnegative amplitude per sample of the historical motion at 384 carrier intervals with Śaṃ. It maximizes a smooth approximation to the worst majority margin, then adds inequalities comparing each outside peak to a selected in-region bin. We freeze the gate and recompute from scratch with the original carrier. No fitted waveform is saved or offered as a Studio option.

On the test machine it scored six of six with a minimum share near 50.2%. The range across retained samples still spanned about 97.5% of Om for each sound. The weakest syllable retained about **0.088%** of its original time-domain energy. The gate had 158 disconnected runs. At 128 and 256 intervals the same gate passed only three of six. At 384 with 16-times denser spectral sampling it passed five. Smoothing it with a three-sample moving average gave three. This is a counterexample to a claim that every common gate fails on every historical grid. The experiment uses the answers and selects a fragile result. It supplies no physics.

## Reproduce

From the repository root, install [the core Python packages](requirements-core.txt), prepare the TypeScript project and run [the export](../export.mjs). The default scratch directory is `Studio-physics-20261224` in the system temporary folder. All research commands respect `STUDIO_PHYSICS_DATA` when set outside the repository.

```sh
npm ci
node node_modules/vite-node/vite-node.mjs research/export.mjs
python research/physics/windows.py --certificate
node research/envelope.mjs
python research/physics/windows.py --extensions
python research/physics/windows.py
```

The first Python option prints 36 Studio checks and a Local positive control in about 15 seconds on the test machine. The JavaScript command independently checks the native Studio matrices. The second Python option prints the 36 Cubic and Fading six-seed checks, the 15 energy bounds and the adversarial example. The full run also enumerates intervals and tests time and area coverage. It writes `windows.json` in the scratch directory and took about ten minutes here with one BLAS thread. After setup only the exported `studio.json` and the tracked [carry profile](../results/carry-profile.json) are needed. No new recording, network access or audio output is involved.

The local optimizer can settle on a different gate with another library version or floating-point order. Inspect the resulting replay statistics. The numerical certificates, exhaustive interval counts and analytic inequalities stand independently of that fitted control.
