# Where is the acoustic energy of the air?

An independent check of **what to measure** in the [branched tract](NASAL.md). The shape, transfer matrices, radiation loads and digitization errors are shared with [nasal.py](nasal.py). This is a second calculation on the same model. We had already seen the pressure results before adding kinetic energy and the substitution controls.

The robust part here is a shift from /ɑ/ toward /m/ **along the model airway**. With a conventional energy measure, /u/ fell between them in 115 of 180 nominal source conditions. Substituting /i/ for /u/ reproduced the order in 107 of those 115 cases. These numbers cannot locate a chakra or fix a sweep endpoint.

## What was calculated

[Pruthi and Espy-Wilson, 2006, Figure 1](https://www.isca-archive.org/interspeech_2006/pruthi06_interspeech.pdf#page=2) supply the printed tract profiles. Use one static shape at a time. The positions A, U and M below stand for /ɑ/, /u/ and /m/. Keep the source the same for each member of a comparison. There is no recording of a continuous Om here.

Each fluid element stores energy by compression and by movement. Use the small-signal expression in [C. Julian Chen, equation 1.43](https://www.columbia.edu/~jcc2161/documents/HumanVoice.pdf#page=41) and average over a period. For sinusoidal **peak** phasors, pressure P in Pa, density ρ in kg/m³, sound speed c in m/s, volume velocity Q in m³/s and section area S in m²,

~~~text
p = P/(ρc)                       normalized pressure, m/s
v = Q/S                          particle velocity, m/s
E = ρ (|p|² + |v|²) / 4          mean acoustic energy per volume, J/m³
C = Σⱼ wⱼ ∫ x Eⱼ S dx / Σⱼ wⱼ ∫ Eⱼ S dx
~~~

The solver normalizes to unit glottal volume velocity. The same constant amplitude factor and ρ/4 cancel in the centroid C. Integrate in SI units and use path distance x in cm for the reported first moment. This is the energy of air in a plane-wave approximation. Tissue displacement, wall energy storage, mean airflow, emitted acoustic power and perception are separate quantities. Positive distance points away from the glottis along a branch. The coordinate need not increase vertically in the body. A line integral of squared pressure weights a narrow and a wide tube equally at equal pressure and length. Volume weighting and the contribution of air velocity can change the ranking.

Within each section, recover boundary pressures by continuity and the stored arithmetic mean of its two endpoint pressures. If the uniform half-section matrix has diagonal c₁ and pressure-flow entry b₁, the midpoint is given by

~~~text
p_mid = (p_left + p_right)/(2 c₁)
Q_mid = (p_left − p_right)/(2 b₁).
~~~

Propagate to two Gauss–Legendre points in the cell and sum the moments across the pharynx, oral cavity and connected nasal airways. All three blind sinuses load the main airway when enabled. The primary coordinate omits their interiors. A separate check includes their stored energy projected to each branch opening because the distance along a sinus has no unique projection onto this axis.

Use [energy.py](energy.py) after [areas.py](areas.py) in the same Python environment. Run `python -c "import energy; energy.check()"` for the analytic checks alone or `python energy.py` for the full calculation. The latter writes `energy.json` to the research cache. No audio is needed.

## Tests and results

The 180 source conditions cross fundamentals from 80 through 300 Hz in 5 Hz steps with 0, 6, 12 and 18 dB/octave decreases. Give harmonic j a power weight of 10^(−s log₂(j)/10) for slope s, normalized to unit total power through 3500 Hz. The 5 Hz evaluation grid contains every harmonic exactly. These are sensitivity conditions, with equal counts by design. A flat spectrum is an extreme control. A fixed slope is only an approximation to glottal flow spectra, which vary with phonation. See [Gauffin and Sundberg, 1989](https://pubmed.ncbi.nlm.nih.gov/2779199/) and [Measures of Spectral Slope Using an Excised Larynx Model](https://pmc.ncbi.nlm.nih.gov/articles/PMC3276723/).

The reference uses 0.10 cm sections, wall loss and radiation enabled, sinus neck scale 1, closed velum for the two vowels and a 1 cm² opening for M. Compare each row within the same 180 conditions. The three columns of medians summarize the positions independently. Count strict orders within each condition.

| Spatial weight | A median (cm) | U median (cm) | M median (cm) | A < U < M | M > A |
| --- | ---: | ---: | ---: | ---: | ---: |
| Pressure squared per length | 3.44 | 5.55 | 8.85 | 180 | 180 |
| Compression energy | 6.15 | 5.78 | 9.08 | 73 | 177 |
| Kinetic energy | 7.52 | 11.06 | 10.21 | 52 | 162 |
| Both components in main airways | 7.18 | 9.09 | 9.90 | 115 | 177 |
| Both, including sinus energy at openings | 7.18 | 9.09 | 10.13 | 119 | 180 |

For main-airway energy the four slopes in ascending order gave 3, 43, 37 and 32 strict orders per 45 fundamentals. In the nominal M tract the median fraction of stored energy in the three sinuses was 13.8% with a range of 1.0–50.3%. This makes the choice of included air space consequential.

Sweep the same 48 combinations of section size, wall loss, radiation and sinus assumptions as [nasal.py](nasal.py). Each has ten combinations of velum openings. These are 86,400 reused, correlated model conditions across the same shapes. Over the 480 combinations, minimum, median and maximum strict-order counts per 180 were **80, 116 and 161**. For M > A they were **135, 172 and 180**. This cannot provide a prevalence or confidence interval for real voices.

## Does it distinguish U from I?

As an additional check, keep the reference tract assumptions while substituting the supplied /i/ vowel and /n/ nasal at the same openings. Also vary the glottal boundary. With Z the model's input pressure/flow ratio divided by ρc, a source pressure and series resistance R multiply the unit-flow power weights by 1/|Z+R|². Use R = 0 or the local lossless tube impedance 1/S at the inlet. This compares idealized conditions. The source and tract interact more intricately during phonation. See [Wolfe and colleagues on vocal tract impedance](https://pubmed.ncbi.nlm.nih.gov/19649157/).

| Drive | A < U < M | A < I < M | Both orders | A < U < N | A < I < N |
| --- | ---: | ---: | ---: | ---: | ---: |
| Prescribed flow | 115 | 110 | 107 | 33 | 36 |
| Prescribed pressure | 130 | 117 | 113 | 87 | 78 |
| Pressure plus resistance | 109 | 104 | 104 | 32 | 32 |

A rising sequence often survived replacing U by I. Changing M to N had a larger effect. Only three snapshots enter each comparison, so even a correct order cannot establish a continuous path between them. A measurement of time-resolved body vibration during the actual sounds would challenge a different, stronger claim.

## A nasalized U as a separate proposal

The [Sanskrit Documents list](https://sanskritdocuments.org/doc_z_misc_misc/varNAkSharamantrajapasUchi.html) assigns उँ to Ājñā and ॐ to Sahasrāra. This prompted a further exploratory test. Model उँ as /u/ with coupling into the nose while the lips remain open. The source gives no aperture or timing. Vary the velar opening through 0, 0.1, 0.2, 0.4, 0.6, 0.8 and 1.0 cm². Use the digitized vowel shapes and the oral-area adjustment in the tract solver. The opening is a model parameter. These seven samples have no correspondence to the seven body regions. Neither the shape nor the motion of an actual recitation was measured.

Compare the range of the seven snapshots with the range of the three A, U, M snapshots for the same source. For the nominal flow drive and 1.0 cm² opening at M, the median reference range was 4.23 cm. The following counts each have denominator 180. “Inside” means that all seven values lie between that source's A and M in ascending orientation. “Rising” means every successive value increases.

| Fixed oral vowel, varying nasal opening | Median range (cm) | Shorter than A/U/M | Inside | Rising |
| --- | ---: | ---: | ---: | ---: |
| A | 1.24 | 156 | 19 | 0 |
| U | 1.48 | 148 | 91 | 20 |
| I | 1.33 | 167 | 88 | 22 |

For each of the six positive openings separately, the count with the coupled U strictly between the original U and M was 61, 64, 64, 63, 66 and 64. Compare 177, 175, 168, 164, 163 and 161 using the pressure-squared line measure. At the largest opening the median **paired** change from oral U was +0.33 cm, positive in 104 conditions. Subtracting the two marginal medians gives a different statistic and even a different sign here. Retaining all openings avoids choosing an aperture for a preferred answer.

The shorter range also appears for A and I. Switching to prescribed pressure or the resistive source gave U a shorter span in 144 or 151 of 180 cases, respectively. Only 21 or 33 rose at every step. The sweep test uses a sequence of static tracts, so its result is a sensitivity to coupling, independent of any claim about the direction or timing of a felt movement.

## Numerical checks

* A closed-end standing wave in a uniform quarter-wave tube has uniform total energy. The normalized pressure and velocity energy centroids are ½ + 2/π² and ½ − 2/π² respectively. Four tube areas recover these values and the known flow at every section boundary.
* Check inlet, outlets, junction flow conservation and load relations. The largest discrepancy across the main grid, scaled by the greater of 1 or the magnitudes of the two compared values, was below 6 × 10⁻⁷. This checks numerical consistency within the chosen units.
* Across the ten opening combinations at reference settings, two versus four quadrature points differed by less than 4 × 10⁻¹² cm. The geometry is a larger uncertainty. Relative to a 0.025 cm discretization, 0.10 cm sections changed the median main-airway energy centroid by 0.024 cm in absolute value, with a 0.75 cm maximum. Strict order changed in 72 of 1,800 comparisons. At 0.05 cm these values were 0.009 cm, 0.23 cm and 32 of 1,800. Finer cells cannot recover geometry missing from the printed curves.
