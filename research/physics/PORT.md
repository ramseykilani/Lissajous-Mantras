# Does opening the nose during U reproduce Brow?

**The small-opening result fails an independent check.** A numerical model can give U a majority of the retained spectrum at Brow, but its answer changes with the assumed length of the constricted passage. Its predictions also disagree with published nasalance thresholds. More decisively, at the published small openings a monotone response consistent with those thresholds *cannot* give Brow a majority under the specific projection and timing tested. The last result is independent of the airway solver. Larger openings remain an open question.

This check follows [the first nasalance experiment](NASALANCE.md). We had already seen the apparent match. No area, impedance, source, spectral normalization or scoring region was fitted to the match. The proof deliberately studies the proposed Brow region and searches for a certificate of exclusion. It changes no predictions.

## Separate opening area from opening length

The [initial simulation](nasal.py) used a sequence of equally spaced sections interpolated from the opening area to the area just before the nasal passages split. Its first section was both the numerical mesh cell and the effective narrow entrance. A 0.05 cm cell puts half as much length at the limiting area as a 0.10 cm cell. In a narrow cylinder the leading low-frequency series inertance is proportional to length divided by area. Changing the mesh can therefore change the acoustic problem, especially close to closure.

[Pruthi, Espy-Wilson and Story (2007), pp. 3860–3862 and Appendix A](https://bpb-us-e2.wpmucdn.com/sites.arizona.edu/dist/f/80/files/2023/10/Pruthi_2007-1.pdf#page=4) describe the 1994 University of Iowa MRI, decongested at rest, two nasal passages and three side cavities. Their trapdoor calculation varies **only the first 0.34 cm section**. Their second method also reshapes the nasopharynx and corresponding oral sections. [Story (2005), p. 3237](https://bpb-us-e2.wpmucdn.com/sites.arizona.edu/dist/f/80/files/2023/10/story_jasa2005-1.pdf#page=7) sets just the first nasal section to the variable opening. [Bunton and Story (2011), Methods](https://pmc.ncbi.nlm.nih.gov/articles/PMC3638741/) specify unchanged oral geometry, a junction 9.1 cm from the glottis and nasal dimensions based on Story's 1995 dissertation.

[port.py](port.py) uses those details with the numerical profiles from [Pruthi and Espy-Wilson (2006), Figure 1](https://www.isca-archive.org/interspeech_2006/pruthi06_interspeech.pdf#page=2) digitized by [areas.py](areas.py). The first 2 cm of the printed nasal shape runs from 8 to 10 cm in the original drawing. Preserve the branch length when attaching it to the new oral location. Vary the entrance area over a **fixed axial length**, leaving the measured profile beyond it intact. Place the sphenoid shunt 1.95 cm after attachment, the split at 2 cm, left and right maxillary shunts 3.55 and 2.60 cm after the split and each nostril 8.25 cm after the split. The shunt locations approximate the printed figure and are held fixed under refinement. Unlike the earlier interpolation, the area can jump after the port.

The first section length in the 2011 code and the full 1995 parameter deck could not be verified. The 0.34 cm assumption comes from the published trapdoor experiment. A 0.396825 cm alternative uses one tubelet from [Story (2013)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3596841/), who used distributed coupling. This second length is a sensitivity check. No measurements of a person's velum opening during उँ are available here.

[Story (2008), Table I](https://pmc.ncbi.nlm.nih.gov/articles/PMC2377017/) supplies the 44 measured sections per vowel for /ɑ i u/ in the main check. Use the reported increments 0.388, 0.384 and 0.445 cm. The printed total lengths differ slightly from 44 times these rounded values. Split any section containing the new junction without changing its area. Also compare the older digitization and the adult male and female oral shape reconstructions from [Story et al. (2018), Tables II–IV](https://bpb-us-e2.wpmucdn.com/sites.arizona.edu/dist/f/80/files/2023/10/Story_Vorperian_etal_2018-1.pdf#page=21) via [story.py](story.py). For the female oral reconstruction scale the junction by 0.353/0.400 and leave the original nasal geometry fixed to isolate sensitivity. This last combination is synthetic.

## Acoustic calculation

Use the same [tube matrices, loads and frequencies](NASAL.md) in the reference calculation. The source is a prescribed glottal volume flow. Pressure p is acoustic pressure divided by ρc, and Q is volume flow. Work internally in SI units. At each junction, pressures agree and flows add. Blind sinuses terminate in Q = 0. Parallel branches give the sum of their input admittances. Let Y be the admittance and G the coherent sum of nostril flows per unit p at the far end of the inlet. For the backward inlet transfer matrix with equal diagonal entries c₁ and off-diagonal entries b and d,

~~~text
Y_n = (d + c₁Y)/(c₁ + bY)
G_n = G/(c₁ + bY)
p_junction = 1/(C + D(Y_n + Y_o)).
~~~

C and D are the bottom row of the pharynx transfer matrix, Y_o the oral input admittance. At zero opening set Y_n and G_n to zero. For each exit use junction pressure times its gain to obtain the volume flow. As in [nasalance.py](nasalance.py), use frequency times volume flow for radiated pressure at a common distance, then N = RMS(nose)/(RMS(nose)+RMS(mouth)). This omits the trachea, glottal feedback, time-varying excitation, skin radiation, wave propagation outside the tract and instrument pickup. Reusing the 2008 table does not reproduce the entire 2011 calculation.

Extra loss models test the sensitivity of the inlet result.

* [Story and Bunton (2017), Appendix A, equations A4–A8](https://bpb-us-e2.wpmucdn.com/sites.arizona.edu/dist/f/80/files/2023/10/StoryBunton_SpeechComm2017-1.pdf#page=16) supply a yielding-wall model with 15 Hz mechanical and 200 Hz closed-tract resonances, resistance-to-mass ratio 408 rad/s and thermal parameter 4 rad/s. Reverse the transfer direction and normalize pressure. Also set just the nasal thermal parameter to 72 rad/s using [Sondhi and Schroeter (1987), Table II](https://www.cs.cmu.edu/~ziada/selectedpapers/Maeda/sondhi_schroeter.pdf#page=6).
* For a narrow circular inlet separately use the Zwikker–Kosten viscous and thermal boundary layers. See [Ernoult and Kergomard (2020), equations 20–25](https://doi.org/10.1051/aacus/2020005) and [the dynamic density and bulk modulus in equations 115–116](https://aaltodoc.aalto.fi/bitstreams/66b9c823-b6e7-416a-bc74-97fcb80c6d6b/download#page=55). In the thermal Bessel ratio the denominator uses the thermal argument, matching equation 116 and the isothermal low-frequency limit. Assume kinematic viscosity 1.5 × 10⁻⁵ m²/s, Prandtl number 0.71 and heat-capacity ratio 1.4. This replaces the inlet loss law. The round, rigid hole is a modeling assumption. One sensitivity adds 0.85 times the equivalent inlet radius to the effective length, by analogy to [a baffled constriction](https://www.lam.jussieu.fr/Membres/Fritz/HomePage/THESE/Publi/FritzWolfe_JASA05.pdf#page=10).

## Simulation checks

We compare 21 openings from 0 to 0.05 cm² by 0.0025 cm². At each, use 89 through 105 Hz in 1 Hz steps, each with four slopes (0, 6, 12, 18 dB/octave). This gives 68 static source conditions. Full bandwidth here extends through 3,500 Hz. Compare the two conventions for a fourth-order 350–650 Hz Butterworth bandpass, four poles total or four per edge.

[Bunton and Story (2011), Results under Nasalance](https://pmc.ncbi.nlm.nih.gov/articles/PMC3638741/) report the following 32% crossing areas. Compare the **first** grid value reaching 32% in each simulation. Allow one grid step of error for a crossing. For an absent crossing, require the simulation also to stay below the threshold. This treats the paper as an external simulated comparison, with no inference about clinical significance.

| Condition | A | I | U |
| --- | ---: | ---: | ---: |
| Published wide | above range | 0.0300 | 0.0375 |
| Published limited | 0.0475 | 0.0175 | 0.0300 |
| Reference wide | above range | above range | above range |
| Reference limited, four total | 0.0125 | 0.0050 | 0.0050 |
| Reference limited, four per edge | 0.0075 | 0.0075 | 0.0050 |

The simulation rows use the pointwise median of the 68 responses. The reference uses Story 2008, a 9.1 cm junction, a fixed 0.34 cm entrance, a 0.10 cm target mesh elsewhere, all sinuses, baseline wall losses and radiation loads. On individual responses, **no source and geometry combination got more than three of six checks right together** across 107 settings and either interpretation of the filter. This includes 27 settings apiece for the 2008 measurements and two 2018 reconstructions, 26 for the older digitization. A correct slope order alone can give a misleading impression. In the reference the order I > U > A of fitted slopes occurs in 16/68 wide and 68/68 or 65/68 limited conditions.

### Apparent location

Use [the earlier comparison](NASALANCE.md) unaltered for nasalized U. A hit requires motion, a unique leading region at the 1% peak tolerance, and over half the retained power there. Each count below is out of 1,620 dependent conditions, crossing 45 source fundamentals (80–300 Hz by 5), four slopes, three filters and three maximum openings (0.01, 0.025, 0.05 cm²), starting from zero. A count is neither a participant count nor evidence of bodily location.

| Uniform inlet length, cm | Story 2008 | Earlier digitization | 2018 male | 2018 female |
| --- | ---: | ---: | ---: | ---: |
| 0.05 | 1,288 | 1,373 | 1,397 | 1,436 |
| 0.10 | 1,096 | 1,167 | 1,205 | 1,307 |
| 0.20 | 878 | 862 | 915 | 1,068 |
| **0.34** | **585** | **528** | **569** | **810** |
| 0.396825 | 487 | 420 | 498 | 737 |
| 0.68 | 168 | 186 | 227 | 484 |
| 1.00 | 65 | 95 | 124 | 333 |

The original changing-geometry calculation gives 1,338, 1,121 and 798 at mesh sizes 0.05, 0.10 and 0.20 cm. Holding only the oral shape fixed gives 1,339, 1,122 and 798. By contrast, the 0.34 cm fixed entrance with the 2008 shapes gives 584, 585 and 583. Refining the remaining airway to 0.0125 cm gives 586, with seven changes of individual decisions relative to 0.10 cm. The median absolute change in N was 0.00084 and maximum 0.0433. Refining the aperture interpolation from 21 to 81 points gave 588, with three decisions changed. The simulation remains limited by the input curves.

In the 2008 reference, using yielding walls gives 485, adding the larger nasal loss coefficient gives 371, and also replacing the inlet by the circular viscothermal model gives 300. Increasing the latter effective length by 0.85 radii gives 166. Replacing just the inlet gives 469. Removing all sinus branches gives 151. These comparisons identify sensitivity. None qualifies a model by its proximity to Brow.

### Larger apertures

[Bunton (2015), Results under Nasalance](https://pmc.ncbi.nlm.nih.gov/articles/PMC4440335/) reports 24 openings from 0.04 to 0.50 cm² by 0.02, with the curves flattening around 0.20 wide and 0.18 limited. The 0.16 value in the perceptual discussion pertains to the listeners. We check the reported I > U > A order over the larger range using the mean of the 24 samples per vowel and separately at all samples. Each count is out of 68 static sources.

| Loss choice with Story 2008 | Wide mean / all | Limited four total, mean / all | Limited four per edge, mean / all |
| --- | ---: | ---: | ---: |
| Reference | 0 / 0 | 58 / 16 | 59 / 35 |
| Yielding, nasal and viscothermal inlet | 0 / 0 | 51 / 12 | 43 / 21 |

The median fitted slopes decline after the reported transition in all these comparisons. Simulating a ramp from zero to each of the 24 maxima gives 10,301/12,960 and 11,423/12,960 apparent hits respectively. Those ramps are an extra assumption. The paper used separate vowels at fixed openings. Both models still miss the wide-band ordering. Neither the measured area of a practitioner’s nasal opening nor its timing in a mantra follows from this study.

## A test independent of the simulated airway

Suppose a nasalized U opens from zero to any positive maximum A ≤ 0.05 cm². Use the following proposed projection on one full pass, sampled at tᵢ = i/n, i from 0 through n−1.

~~~text
α(t) = A (1 − cos πt)/2
N(α) ∈ [0,1], nondecreasing
h(t) = min(0.975, (1+N(α(t)))/2)
r(t) = sin πt
q(t) = [4h(t)(1−h(t))]^(1/4)
xᵢ = r(tᵢ) q(tᵢ) exp(i φᵢ)
fᵢ = 32 + b h(tᵢ)
φᵢ₊₁ − φᵢ = π(fᵢ + fᵢ₊₁)/n.
~~~

The sinusoidal radius and the ordinal mean of U's fixed placement 1 with fractional nasalance are design assumptions. The waveform uses the same phase convention as [Studio](../../src/math/fourier.ts). No monotonicity of the actual microphone signal is asserted.

Let N ≤ p through aperture a. With p = 0.32, we can use 0.035 and 0.0275 cm² as the last small openings one step *before* the two published U threshold locations. This assumes those reported locations are first crossings of a monotone curve. If the value right at the reported location is ≤ 0.32, the additional rows below apply. Only the two earlier locations are needed.

For n = 1024 the rigorous inequalities evaluated numerically give these ceilings on Brow share, rounded up. Exclusion applies to a strict majority of retained band power, regardless of which single bin wins.

| Aperture through which N ≤ 0.32 | 128 intervals | 256 intervals | 384 intervals |
| --- | ---: | ---: | ---: |
| 0.0275 | 49.26% | 46.67% | 45.79% |
| 0.0300 | 43.24% | 40.67% | 39.80% |
| 0.0350 | 31.42% | 28.97% | 28.14% |
| 0.0375 | 25.92% | 23.56% | 22.77% |

The 256-interval test still gives a ceiling below 47.9% if N is allowed to reach 0.40 through 0.0275 cm². The program gives bounds, with no claim of tightness. An opening already present at the start, a larger final area, a different ramp, a nonmonotone N, a different mapping or another amplitude law requires its own calculation.

### Early phase leakage

Write x = e+l, with e the prefix at apertures ≤ a calculated using the largest allowed maximum, and l the remainder. Each is zero elsewhere. Thus the cut j is common to every maximum ≤ 0.05 in the stated class. Let E and L denote the squared norms of e and l, R and S the sums of r² on their respective supports. The amplitude factor q decreases or stays constant and q² ≥ √(1−p²) in the prefix. If R ≥ S, comparison to the *same* q at the last early sample gives

~~~text
E − L ≥ √(1−p²) (R − S) = 2m.
~~~

The carrier frequencies in e are nondecreasing within [f₋,f₊] = [32+b/2, 32+b(1+p)/2]. For any Fourier bin k outside this interval, add n to k if needed so f₊ < k < f₋+n. Define

~~~text
u = π(k − f₊)/n
v = π(k − f₋)/n
Mₖ = [cot(u/2) + tan(v/2)] / 2.
~~~

Then the **unitary** Fourier transform satisfies |(Fe)ₖ|² ≤ Mₖ²/n. To see this, take the unweighted demodulated phasor zᵢ = exp(iφᵢ − 2πiki/n). On any subinterval of the prefix, zᵢ₊₁/zᵢ = exp(−2iθᵢ), where θᵢ is nonincreasing in [u,v]. Extend the last increment by a copy if needed. Write zᵢ as (zᵢ₊₁−zᵢ)cᵢ with cᵢ = −½ + (i/2)cot θᵢ. Summation by parts bounds the unweighted sum in magnitude by the two endpoint magnitudes of c plus its total variation. The real part is fixed, the imaginary part monotone, so the result is at most

~~~text
(csc u + cot u + csc v − cot v)/2 = Mₖ.
~~~

For weights rᵢqᵢ integrate the indicators of rᵢ ≥ s and qᵢ ≥ t over the unit square in (s,t). Each intersection is an interval or empty because r is unimodal and q is nonincreasing. The same bound applies to the weighted sum. The unitary transform divides it by √n. This step needs no assumed smoothness of N.

### Simple bound

Use masks T for Brow, G for the retained bins from 32 through 32+b and O for the complement of G. Let B and H be the sums of Mₖ²/n over T and O respectively. The half-power gap is

~~~text
D = ‖TFx‖² − ½ ‖GFx‖²
  = ‖TFx‖² + ½ ‖OFx‖² − ½(E+L).
~~~

Write y = ‖OFl‖. Then ‖TFl‖² ≤ L−y² and ‖OFx‖ ≤ √H+y. Increase the target cross term to 2√(BL) and maximize −y²/2 + y√H. Since L ≤ S,

~~~text
D ≤ B + H + 2√(BS) − m.
~~~

This suffices for both nominal U crossings at the default resolution. For the more conservative 0.0275 threshold the bound can be positive. Two refinements follow.

### Lower window and interaction across the cut

Define a Fourier weight w in [0,1], supported on retained bins below Brow. Let k₀ be the first Brow bin. Taper from zero at bin 31 up to one at f₋ − (f₋−32)/4 and from one at f₊ + (k₀−f₊)/4 down to zero at k₀. Use a half cosine on each taper and one between them. The window serves only to prove a bound. The original region scores stay fixed.

Set K = F* diag(w) F, where * denotes conjugate transpose. Let A₀ be the sum of (1−wₖ)Mₖ²/n outside [f₋,f₊]. The weight is exactly one inside. Hence e*Ke ≥ E−A₀. Since K is positive semidefinite and has no weight in Brow or outside G,

~~~text
D ≤ (E+L)/2 − x*Kx
  ≤ A₀ + 2 |l*Ke| − m.
~~~

Bound |l*Ke| by summing rᵢ rⱼ |Kᵢⱼ| over i in the late segment and j in the early one. The matrix is circulant, so a single inverse FFT and a time-domain correlation suffice. At 256 intervals and a = 0.0275 cm², A₀ ≈ 6.8845, the cross-term bound is 6.1725 and m ≈ 30.6893. Even this gives D ≤ −11.45, excluding a majority.

### Retain the late quadratic term

A sharper bound keeps l*Kl and is useful at 128 intervals. In the early/late block decomposition of K, let X denote the late-by-early block and Kₗ the late square block. For any positive diagonal W, Hₗ = Kₗ + W is positive definite. Completing the square gives

~~~text
−l*Kₗl − 2 Re(l*Xe) ≤ e* X* Hₗ⁻¹ X e + l* W l.
~~~

Use Wᵢᵢ = 10⁻⁴ + (Σⱼ |Xᵢⱼ| rⱼ)/4. This positive shift was chosen for tightness after comparing candidate bounds. It has no effect on the readout or physics. With rₑ and rₗ the two pieces of r, take elementwise absolute values,

~~~text
D ≤ A₀ + rₑᵀ |X* Hₗ⁻¹ X| rₑ + rₗᵀ W rₗ − m.
~~~

The code checks positive definiteness and increases the bound for solve error by R ‖X‖_F ‖HₗY−X‖_F / min diag W, where Y is the computed solution. For a negative upper bound d on D, retained energy ≤ R+S gives a ceiling ½ + d/(R+S). The table takes the smallest of the three upper bounds, adding a 10⁻⁸ numerical allowance before division. Arithmetic is double precision. These are analytic inequalities evaluated numerically without interval arithmetic.

## Reproduce and challenge

Prepare `studio.json` with [the Studio exporter](../export.mjs). Run [areas.py](areas.py) and [story.py](story.py) in the research environment. Run `python port.py` here. It writes `port.json` to the research cache. The two 2018 reconstructions are included if the corresponding cache files exist. The 2008 data are the three numerical parameter vectors in `story2008()`. No recording is read or written.

The script tests the outlet transfer against direct calculation, checks subdivision of the same port into 15 cells, tests passive power and determinant one for each transfer law, and checks the limit as the opening shrinks. For each row and resolution in the bound table it evaluates 50 random monotone interpolations and 66 abrupt step examples, including near-closure of the oval, against the leakage and share bounds. These tests challenge implementation errors. The inequalities themselves cover the continuum of admissible curves.

A useful next measurement would record separate calibrated lip and nostril channels together with the opening trajectory during actual nasalized vowels. A different response at larger openings, a different time profile or an independently motivated mapping from airflow to body coordinate could change the result. The paper's fixed-aperture simulations identify none of those quantities for a mantra.
