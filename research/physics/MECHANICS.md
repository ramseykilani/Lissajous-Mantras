# Could a standing wave pick out the seven regions?

## Design recorded 26 December 2026, before computing this comparison

We know Studio’s guide, the candidate order, the [head and throat comparisons](REPLICATION.md) and [torso evidence](TORSO.md). This additional exploratory test asks about a different mechanism. Could **longitudinal vibration of a single body-length column** account for a row of seven sites and for different sounds focusing at individual sites? A visual match to a spatial pattern, a local concentration of vibration, a moving maximum and a sensation are four different claims.

Use a uniform straight line of physical length L measured in meters. Start at the seat, end at the vertex. Test free and fixed ends in all four combinations, every internal normal mode from 1 through 24, displacement and strain separately. Predict the antinodes from the boundary conditions alone. Inspect every mode with seven antinodes, report the implied frequencies and the location of *all* its maxima. Then score them against the existing three [guides](../SWEEPS.md), with no rescaling, gain curve, spatial offset, pitch change or hidden choice of harmonic. Report the shares of squared amplitude integrated over each region. Compare the time-averaged kinetic and elastic energies. No assumption that the seventh mode is favored over its neighbors.

Test size and frequency using all six sitting heights from the [civilian anthropometry table](https://www.ncbi.nlm.nih.gov/books/NBK216490/?report=printable), the eight A/U group pitch means in [TORSO.md](TORSO.md), 5, 5.5 and 6 Hz for principal whole-body motion, the approximately 30 m/s lung transmission estimate, every healthy lung surface speed in [Zhang et al. Table 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC5743597/) and the four fresh-tissue compression speeds in the [Keijzer et al. report](https://indico.kit.edu/event/307/contributions/1823/). Keep the media and types of wave separate. Use the surface measurements at their own frequencies. Compute required speeds for each seven-antinodes interpretation. Report the implied wavelengths or phase accrual even when the medium clearly cannot span the person. This is a scale check. A single voice can excite a mixture of modes, and a vibrating seat and a larynx apply different forces.

For a stronger test, allow arbitrary frequencies, wave speeds, reflection phases and attenuations on the **source-free lower portion** of a uniform line. Use a lower length fraction of at least 0.60, slightly shorter than every paired-percentile sitting shoulder/vertex ratio from the same table. This is a deliberately favorable geometry for the lower region, conditional on drive from above that segment. Bound the share in the first 15% of *that segment*, then apply the bound to the first Studio region. Include a control with a drive well below shoulder level and a check of equal bands. Compare reflected and traveling waves, and verify the integral calculation independently. The question is whether a local **majority** of spatial mean-square vibration is possible, even with a perfect choice of voice frequencies. A guide is used only to evaluate predictions and the extent of the bound.

If such an idealization works it will still need phase-resolved validation on people. If it fails it cannot rule out different mechanisms such as distributed drive, multiple coupled paths, nonuniform tissue, slow respiratory motion or perception. No part of Studio changes. No raw data, microphones or sound generation are involved.

## What the arithmetic says

A fixed seat and free head give an appealing pattern. In the seventh longitudinal mode the displacement peaks at **1/13, 3/13, 5/13, …, 13/13** of seated height. Each Studio region contains one. All seven peaks have identical amplitude. The largest region by integrated squared displacement, Navel, gets **18.62%**. The total time-averaged elastic plus kinetic energy per unit length is **uniform**.

There is a stronger restriction. For a single uniform lower segment with no driving force in the bottom 60% of the body and a reflection amplitude of at most one at the bottom, **at most 48.0585%** of spatially integrated squared motion can fall in the Studio Root region. This is an upper bound even if one could choose the voice spectrum, wave speeds, losses and reflection phases at will. The mathematical argument below works for the stated linear model. A second coherent path with a different wave speed, a different coordinate for body height or a local source of vibration can break the assumptions.

These results concern physical vibration. Studio’s `32 + 256h` is a synthetic frequency in **cycles per pass** used to display a proposed height trajectory. Neither that spectrum nor a person’s experience is a measurement of squared displacement along the body. No part of this test requires an audible Om to change pitch or to start or finish at a specific point.

## Which things vibrate?

* [Sundberg’s recordings in seven singers](https://doi.org/10.1044/jshr.2603.329) found a contribution from subglottal pressure oscillations to vibration at the sternum. [Kitamura and Ohtani](https://doi.org/10.3389/fpsyg.2015.01682) measured facial surface velocity during phonation. Voice can produce vibration at multiple locations. Sensor position, voice production, harmonic content and loading matter. See also [TORSO.md](TORSO.md) and [CLOSURE.md](CLOSURE.md).
* [Matsumoto and Griffin](https://doi.org/10.1006/jsvi.2000.3133) measured the response to externally driven vertical vibration in eight men. The principal apparent-mass resonance was 5–6 Hz. They measured the head, six spinal locations and pelvis. Their experiment did not establish an ideal axial mode series during self-voicing. Treating this peak as the first nonzero resonance of a uniform column is a scale test only.
* [The 125–500 Hz lung-sound experiment](https://doi.org/10.1152/jappl.1983.55.6.1862) found mean transit times of roughly 2–5 ms from the trachea to different chest locations in men breathing air. The inferred speed was approximately 30 m/s. This is an effective transmission speed in the thorax. Substitution for a uniform phase speed from seat to head is a hypothetical extrapolation.
* [Zhang and colleagues, Table 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC5743597/) excited the chest wall and tracked the phase of waves on the lung surface. We use all 18 location-by-frequency means from the illustrative healthy participant, measured during breath holding. These are much slower, local surface waves. The ultrasound probe used to observe them has its own frequency.
* [Keijzer and colleagues](https://indico.kit.edu/event/307/contributions/1823/) measured acoustic speeds of 1,456, 1,559, 1,564 and 1,574 m/s in fresh tissue samples via pulse echo. These ultrasound data for compressional waves illustrate a fast scale. They give no measured velocity for a 130 Hz whole-body mode.

## A row of sites without a preferred syllable

For a lossless uniform elastic rod let y be fractional distance from seat to head. Write H for the number of half wavelengths across length L. The longitudinal wave equation with fixed displacement or zero traction at each end gives the following positive-frequency modes. The free/free rigid translation at zero frequency is omitted. See [Purdue’s derivation of longitudinal normal modes](https://www.physics.purdue.edu/~jones105/phys42200_Spring2014/notes/Phys42200_Lecture16.pdf#page=7) and [MIT on pressure and particle motion](https://ocw.mit.edu/courses/6-013-electromagnetics-and-applications-spring-2009/50a609ff2cc992401a099bca53801474_MIT6_013S09_chap13.pdf#page=6).

* With matching ends, H = n. With different ends, H = n − ½. Mode frequency is f = Hc/(2L) in hertz for speed c in m/s.
* Displacement is proportional to cos(πHy) at a free lower end and sin(πHy) at a fixed lower end. Strain is the spatial derivative divided by the appropriate length scale. Its maxima occur where displacement vanishes. A fluid pressure wave in an ideal duct likewise has pressure maxima at velocity nodes in a pure standing mode.
* The normalized squared profile is 1 + σ cos(2πHy) with σ = +1 for a cosine and −1 for a sine. For a given mode velocity and acceleration share the displacement profile after normalization. Displacement, velocity, acceleration, stress and pressure themselves have different units. In this lossless model, the cycle-averaged kinetic and elastic energy profiles have equal prefactors because E(πH/L)² = ρ(2πf)² for modulus E and density ρ. Their sum is constant. Net mean power flow is zero in a pure standing wave.

The 192 combinations produced eight seven-peak descriptions and four distinct spatial profiles. Each row below applies to the specified displacement mode and the strain profile obtained by swapping free with fixed at *both* ends. The same mode number is retained in the swap.

| Lower / upper displacement boundary | n | H | Antinodes, j = 0…6 | One per Studio region | Largest regional share | Hz if first mode is 5–6 Hz |
| --- | ---: | ---: | --- | --- | ---: | ---: |
| free / free | 6 | 6 | j/6 | yes | 17.67% | 30–36 |
| fixed / free | 7 | 6.5 | (2j + 1)/13 | yes | 18.62% | 65–78 |
| free / fixed | 7 | 6.5 | 2j/13 | no | 21.81% | 65–78 |
| fixed / fixed | 7 | 7 | (2j + 1)/14 | no | 18.85% | 35–42 |

Both alternative guides, equal bands and equally spaced endpoints, give one antinode per region in **all four** patterns. The geometry does not select seven. A free/free mode n supplies n + 1 equally spaced displacement maxima for any positive n. A single normal mode has stationary nodes. Changing its strength cannot make that pattern travel.

## Frequency and length checks

Use the six sitting heights 0.786, 0.850, 0.907, 0.842, 0.906 and 0.967 m from the [anthropometric table](https://www.ncbi.nlm.nih.gov/books/NBK216490/?report=printable). Cross every height with each published [Omkar A and U mean F₀](https://jcdr.net/article_fulltext.asp?id=21111), ranging from 129.23 to 223.40 Hz. F₀ is vocal-fold repetition rate. These are group summaries from different people and studies. No individual had these quantities jointly observed here.

| Assumption | Scale check |
| --- | --- |
| Seven antinodes at one of those voice fundamentals | The required uniform speed is 33.86–72.01 m/s for H = 6, 31.25–66.47 for H = 6.5 and 29.02–61.72 for H = 7. |
| Effective 30 m/s throughout the line | Those pitch and size combinations span 6.77–14.40 half waves. H = 6.5 would require 100.83–124.05 Hz. H = 7 would require 108.58–133.59 Hz, overlapping the low pitches, but its antinodes miss the Studio layout. Even a full end-to-end transit at 30 m/s would take only 26.2–32.2 ms. |
| Local surface speeds at 100, 150 and 200 Hz | Wavelengths are 18.3–20.9, 16.8–17.9 and 14.9–16.4 mm, respectively. Extrapolation over the full line gives 75–106, 88–115 and 96–130 half waves, rounded. |
| Fast compressional speeds throughout the line | Those fundamentals give 0.13–0.30 half waves. The seven-antinodes modes would require about 4.5–7.0 kHz. |

The calculations use **different** physical probes. None supplies evidence for a single coherent axial wave traversing the entire body at a preferred speed. Higher vocal harmonics, structural dispersion, damping and changing sources could all matter. A high harmonic that happens to match one eigenfrequency would still leave the problem of selecting a specific region.

## A concentration bound for an arbitrary voice spectrum

Use fractional distance x along just the lower source-free segment, from its lower end at 0 to its junction with the rest of the system at 1. Suppose its physical length D is at least 0.60L. This is an assumption about drive and geometry. The ratios of sitting shoulder to sitting height in the six paired **marginal percentiles** above range from 0.626 to 0.680. They are neither measured individual ratios nor measurements of where vibration is generated. With the additional assumption of a linear seat-to-head ruler, Studio’s first interval [0, 0.09] occupies at most w = 0.09/0.60 = 0.15 of this segment. A bound on this segment’s fraction also bounds the whole-line fraction, since the rest can only increase the denominator.

### A single frequency

At any positive frequency let q = 2πfD/c be the phase across this segment in radians. At zero loss any coherent incident and reflected waves belong to the span of the orthogonal pair

    C(x) = cos(q r),   S(x) = sin(q r)/q,   r = 1/2 − x.

Use the continuous limit S = r at q = 0 to enlarge the family. Their squared norms on the full unit segment are A = (1 + sinc q)/2 and B = (1 − sinc q)/(2q²), where sinc z = sin(z)/z and B(0) = 1/12. For arbitrary complex coefficients, Cauchy–Schwarz gives

    |u(x)|² / ∫₀¹ |u|² dx ≤ C(x)²/A + S(x)²/B.

Integrate the right side on [0,w]. For q ≥ 3, the magnitude of sinc q is at most 1/3. The sum of the two **unscaled** trigonometric squares is one, so the bound is at most 3w = 0.45.

For 0 ≤ q ≤ 3 the function `certificate` in [mechanics.py](mechanics.py) covers the **entire continuum** with rational bounds. Divide both [0,3] and [0,w] into 60 intervals. On each rectangle [a,b] × [l,h] the two squared norms are smallest at b. This follows because, for |r| ≤ 1/2, both cos(qr) and sinc(qr) are nonnegative and decreasing in q. On the smaller x interval use C(l…h) ≤ cos(a(1/2 − h)) and S(l…h) ≤ (1/2 − l) sinc(a(1/2 − l)). These follow from monotonicity in q and the fact that a|r| ≤ 1.5 < π/2.

Replace each numerator’s cosine or sinc by its degree-four Taylor upper bound before squaring. Use the degree-ten lower bound on sinc b for A and the degree-eight upper bound on sinc b for B. The alternating-series remainders have the required signs throughout these ranges. Sum rectangle bounds over x, then take the maximum over q intervals. The larger of the two q-range bounds is **0.4805847292** rounded up. All bounding operations use exact rational numbers. Subdivisions of 20, 30 and 120 per axis give ceilings 0.485806, 0.483019 and 0.479500. Increasing resolution tightens this certificate without changing the conclusion.

### Loss, reflection and sums of frequencies

Let α ≥ 0 be amplitude loss in nepers over the segment and R a complex amplitude reflection coefficient at the bottom with |R| ≤ 1. Assume a single scalar propagation path per frequency. Up to a common scale the field is

    uα(x) = exp((α + iq)x) + R exp(−(α + iq)x).

Its squared magnitude is the corresponding lossless squared magnitude plus

    d(x) = exp(2αx) − 1 + |R|² (exp(−2αx) − 1).

The cross term is unchanged. Since d(0) = 0 and d′ ≥ 0, d contributes at most fraction w of its integral to [0,w]. Adding that component cannot exceed the preceding bound. The derivative of the field changes the reflection sign and introduces a common factor, so strain obeys the same inequality. The condition on |R| is explicit. It is not a claim about every impedance termination in a lossy medium.

The argument applies separately at every frequency. Integrating squared motion over all time for a finite-energy signal uses Parseval’s identity, and a sustained periodic signal has the equivalent cycle average. Thus any mixture with nonnegative spectral weights and spatially constant measurement gain per frequency obeys the bound. It also holds separately for mean-square velocity and acceleration. It need not hold in an arbitrarily cropped time window, for different waves interfering at the same frequency on several paths, for location-dependent gain or for a nonlinear sensory criterion.

### Checks and scope

* Across 3,840 deterministic examples, integration of the complex field by 128-point Gauss–Legendre quadrature agreed with the analytical integrals to within 3 × 10⁻¹⁴ scaled absolute error in the reference run. These are numerical checks, separate from the proof.
* Try the field sin(0.25(2/3 − x)) with unit reflection magnitude. The first 15% contains 47.40% of the segment’s squared amplitude. Shortening the source-free part to 40% of seated height puts 62.93% of **segment** squared amplitude in the same Root interval. Keeping the original 60% but using seven equal bands instead gives 65.17%. Neither example determines the mass above the segment. They show why the endpoint geometry and guide must be stated.
* The checks answer a deliberately restricted vibration question. They cannot establish a location for mental recitation, identify how a felt sweep arises, rule out a distributed drive from the respiratory system or determine the right Om limits. A direct test would need simultaneous calibrated amplitude and phase along the torso and head, with placement specified independently of the guide. A genuine axial mode predicts reproducible minima and phase changes across those minima. Separating the voice-frequency motion from respiration and from the slower movement of an amplitude envelope is essential.

Run the [Studio numerical export](../export.mjs) first, then `python mechanics.py` from this directory with NumPy and Requests installed. It reads only the exported guide and the published pitch constants in [torso.py](torso.py), writes `mechanics.json` to the external research cache and checks all assertions. To inspect a finer certificate run `python -c "from mechanics import certificate; print(float(certificate(cells=120)))"`. No recordings or network access are required.
