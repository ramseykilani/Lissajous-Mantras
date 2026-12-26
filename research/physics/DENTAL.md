# Does the dental reference survive physical measurement?

**The teeth provide a useful anatomical landmark. The measured linear scale is a poor match to the successful ordinal scale.** The graph uses a unitless Fourier carrier for movement. Its peaks are independent of acoustic pitch. The measurements below constrain a model input, and give no direct body-height observations.

In the exploratory [Local model](../paths.ts), dental to lip spans one quarter of the whole path. Replacing that quarter with physical-length estimates makes Vaṃ cluster with Laṃ. With the midpoint rule, a fraction at or below .130 cannot recover the five lower targets even if all three posterior positions are free. A second, exploratory calculation can recover those five under several extra assumptions about touch and where the tract ends. Both models collide at Brow. The independent evidence does not justify adopting either as a complete seven-region law.

**Reproduce** from this directory after [exporting Studio references](../README.md). Run `python dental.py --geometry` for the published tables, figure readings, constraints and controls, or `python dental.py` after [the MRI extraction](PLACE.md) to include the speaking data. [The script](dental.py) is offline. It writes `dental_geometry.json` or `dental.json` to the study cache. The two commands share the same numerical checks and deterministic data. Additional probes below include the direct French midline measurement and a sensory reweighting prompted by the physical results. Treat the latter as exploratory throughout.


## Questions fixed before calculating the new comparisons

The [local candidate](../README.md) assigns V to a point halfway from dental to labial, uses a dental origin, makes every place step equally long and retains that location through the vowel and hum. We already know the desired order, earlier [place results](PLACE.md), [effort tests](EFFORT.md), [order constraints](SPECIFICITY.md) and the published measurements discussed below. This additional analysis does not provide a blind test.

Ask what the first two predictions would have to look like in a mouth with **measured proportions**. Keep the published rising Om unchanged. Take the strongest version of the local gesture hypothesis, including a lasting effect across the whole syllable. The measurements need not support that persistence for this conditional test. Use the entire ordinary place vocabulary with one intermediate labiodental and the local midpoint boundaries. Include both readings of Sham. If a necessary condition for the lower five fails, neither an extra Brow syllable nor a final phase of Om can rescue those same five. No evidence here measures Crown directly.

* **Reference.** Check whether oral touch, dental force sensing and tongue support make the incisors a natural reference. Keep tooth loading, air gap, contact location, tongue posture and perceived location distinct. A single anterior contact index can be challenged by [Dixit’s Hindi electropalatography](https://www.internationalphoneticassociation.org/icphs-proceedings/ICPhS2003/papers/p15_1879.pdf#page=2), which reports equal locations for L and R in one vowel context. Test sensitivity to the choice of edge and to vowel context. Infer no unmeasured millimeters for Sanskrit.
* **Anatomical scale.** Let q be the fraction of a complete lips-to-throat path lying between the lips and the dental landmark. In the ordinal model q = .25. In [Vorperian et al., Table I](https://pmc.ncbi.nlm.nih.gov/articles/PMC3135757/), estimate the scale of the anterior segment by lip thickness divided by midline tract length. Compare the same thickness divided by horizontal tract length as a distinct sensitivity, stopping at the pharyngeal wall. Use both reported groups of the oldest cohort as primary and all other cohorts as scale checks. These are ratios of group means under different definitions of length. The back of the lips and the inside of the incisors are distinct points. Keep this an order-of-magnitude test, and calculate what extra distance would change the answer.
* **Speaking control.** Use [the same 84 USC contour runs](PLACE.md). MRI lacks the exact tooth edge, so repeat the calculation with the front of the traced hard palate as a dental proxy. Estimate q at B, P and M closure independently of the six tested consonants. Use the nearest point between the lips on the upper lip and the first segment of the already measured upper contour path in [aperture.py](aperture.py). Use the recorded timing, compare the P/T/K calibration, the smallest lip gap within the sampled consonant, flanking vowels, each consonant and vowel separately, repeats and the V context itself. Average participant results with equal participant weight after taking medians within participants. Test whether the recordings detect lip closure. Keep speaker results aggregate.
* **Moving interval.** First derive necessary limits for L and V without assigning millimeters to R, Y or H. Check the Fourier calculation for **arbitrary posterior spacing** using a conservative bound for a monotone sweep separated from the intended region and norm bounds on changes between sampled parameter values. Score retained power and competing maxima through Studio’s three carrier resolutions. Show where any exclusion ceases to hold. Test the exact halfway model, the full open range of labiodental interpolation weights, attachment to either extreme and the original ordinal positive control. No fitted weight determines a forward prediction.
* **Limits.** A facial anatomy fraction need not be the correct perceptual scale. Actual midline geometry, the chosen phonological labels and the assumption of linear distance require separate tests. If a dimensionless alternative produces the correct ordering, report it separately. Do not insert a correction chosen for chakra agreement.


## Where could the reference come from?

The [Sanskrit semivowel classifications](https://prakrit.info/vrddhi/grammar/chapter-1/) support dental L, traditionally retroflex R, palatal Y and labial V with variation in realization. These give a place inventory. The diagram’s colored vowel markers can illustrate those broad regions. Neither supplies a scale in millimeters. [Speech biomechanics](https://pubmed.ncbi.nlm.nih.gov/32727259/) also gives reasons for distinct lip postures. A lower lip approaching the upper teeth specifies two participating structures. Assigning each equal numerical weight is a modeling choice. With equal weights the arithmetic midpoint minimizes the sum of squared distances to the two structures. Replacing that loss by absolute distance makes every point between them a minimizer.

Three possible physical reasons to use teeth have different predictions.

* **Contact landmark.** The central incisor is measurable. [Dixit, 2003, Table 1](https://www.internationalphoneticassociation.org/icphs-proceedings/ICPhS2003/papers/p15_1879.pdf#page=2) gives a direct challenge. One Hindi speaker produced /bV(l,r,n)Vb/ words in a carrier sentence, ten repetitions each. Read the most anterior row of central tongue contact at the frame with greatest contact on a 96-electrode palate sampled at 100 Hz. Rows are 2 mm apart.
* **Tooth sensation.** [Direct periodontal recordings](https://pubmed.ncbi.nlm.nih.gov/7823098/) show strong sensitivity to changes in small tooth loads. Fifteen of nineteen afferents showed appreciable saturation. The response model uses force, approximately proportional to `F/(F+c)` for static loading. [Orofacial recordings](https://pubmed.ncbi.nlm.nih.gov/12356430/) distinguish responses to contact, pressure and tissue deformation. A sensitive force signal gives no common origin or absolute-distance law for noncontact sounds.
* **Postural support.** [Two-speaker palatography](https://pmc.ncbi.nlm.nih.gov/articles/PMC10065199/) found lateral bracing for 96.7% of analyzed speech time using lateral palate electrodes, with no sensors directly on the molars. [Six-language ultrasound](https://www.cambridge.org/core/journals/journal-of-the-international-phonetic-association/article/lateral-tongue-bracing-as-a-universal-postural-basis-for-speech/EBE7469B7D8EAE9F1EB7FA20C077835C) supports the relative stability of the tongue sides. A posterior support point behind R puts V farther away than dental L and R closer than L. Reversing that ordering also misses `L < V < R`.

| Hindi vowel | First L / R row, mm from incisor edge | Estimated center L / R, mm | Mean L / R electrodes contacted |
|---|---:|---:|---:|
| a | 7 / 7 | 8 / 7 | 40.0 / 23.1 |
| i | 5 / 7 | 7 / 7 | 37.7 / 18.2 |
| u | 11 / 7 | 11 / 7 | 43.1 / 25.1 |

The center calculation assumes contiguous rows, adding `(length − 2 mm)/2`. In /a/ both leading edges tie, so **any function of that measured edge alone gives L and R the same value**. No transform can put V strictly between equal values. Moving into either contact patch gives L at least as far back as R. The contact counts distinguish them. Incomplete R closure in /a/ and /i/, electrode spacing, the single speaker and a Hindi trill all limit transfer to Sanskrit. A point of first contact, the surface area touched, tactile acuity and perceived location in the body are four different measurements.

## A necessary condition before estimating posterior positions

Let `q` be the normalized segment from dental D to lips B. Use unsigned distances from D. D is 0, B is q, and V lies at `λq`. The other three classes are R, Y and H. Keep ordinary bilabials in the full inventory regardless of which sounds are scored. The only dynamics considered here are [Local](../paths.ts) with the cosine clock, no mixing, outer intervals extended by half the neighboring gap then clipped, boundaries at adjacent midpoints, and inset `ε = .025` via `u ↦ ε + .95u`. Keep [Studio’s guide and scoring](scoring.py), including the majority and competing-peak rules, unchanged.

1. If any of R, Y or H is closer to D than B, its interval ends no higher than `ε + .95q`. The first two regions extend to .25. The Fourier bound below excludes majority power in Navel, Heart or Throat in this case for all `q ≤ .20`.
2. Otherwise, for distinct `0 < λ < 1`, V’s interval is forced. Its edges are `ε + .95λq/2` and `ε + .95(1+λ)q/2`. At the midpoint, even reaching .09 for positive time requires `q > .065/.7125 ≈ .09123`. Spectral leakage can put power outside this interval, so the actual FFT still needs to be tested.
3. With these edges, the Fourier bounds exclude V majority whenever **q ≤ .130 at λ = ½**, and whenever **q ≤ .088 throughout the distinct interior range of λ**. Both exclusions hold at all three carrier resolutions. They constrain any *effective* distance fed to this local rule. A transformed metric can change that distance.
4. Exact coincidence with D merges L and V and fails immediately. Exact coincidence with B removes one cell and invalidates the two-edge formula. A deliberate after-the-fact example at `q = 1.47/17.04` with `R = .28, Y = .35, H = 1−q` then passes five at all three resolutions. These posterior values were selected after examining outcomes. This counterexample prevents extending the exclusion to the merged case. It supplies no evidence for those values. The implementation merges distances within `10⁻¹⁰`. Treat those as coincidences.

The original equal-step control `q=.25, λ=.5` passes the lower five at all resolutions. For any change of positions alone, Ś shares Y’s entire trajectory and Ṣ shares R’s. The same retained distribution cannot have majority in two disjoint regions. Those exact readings of Sham therefore cannot add a distinct Brow to the five simultaneous matches. Using a phase of Om as the Brow prediction changes that test. No such choice affects the conditions on the lower five. The rising Om and its possible endpoints remain intact.

## Measured scales

### Direct glottis-to-lip midline

[Maeda and Laprie 2013, Figures 4–5](https://www.isca-archive.org/interspeech_2013/maeda13_interspeech.pdf#page=4) trace the vocal tract of **one French speaker** in ten sentences. The lip tube runs from the incisors to the lip opening along the midline. This directly estimates the distance fraction for vowels. It does not locate a Sanskrit /ʋ/ gesture. The /a,ɑ/ group gives approximately 1.17 cm out of 15.98 cm, or **q ≈ .073**. The global ratio of plotted means is about .082. The authors report a global tract mean of 16.4 cm.

| Vowel grouping | Ratio of plotted means | Range under read-off perturbation | Upper ratio using separate extrema |
|---|---:|---:|---:|
| i | .081 | .069–.093 | .121 |
| e, ɛ | .073 | .061–.085 | .108 |
| a, ɑ | .073 | .061–.086 | .112 |
| ɔ, o | .094 | .082–.106 | .124 |
| u | .107 | .096–.119 | .140 |
| y | .091 | .079–.103 | .134 |

To check the digitization, use Figure 5 on PDF page 4, the embedded plot of 309 × 283 samples. Count rows from zero at the top. The upper axes read 19 to 15 cm between rows 10.5 and 76. The middle axes read 3 to −1 cm between 101 and 166.5. For /a,ɑ/, x ≈ 130, short mean bars at rows 60 and 131, bottom of tract box at 71, top of lip box at 125.5. [`PLOT` in the script](dental.py) supplies all the readings. The sensitivity lets **every bar and axis endpoint drift by ±1.5 rows independently**, giving up to three rows of relative shift. This is a digitization tolerance, separate from sampling or measurement uncertainty. The last column deliberately combines extrema that may occur at different times. Even this check stays below .130 for /a,ɑ/. The rounded vowels deserve separate attention.

### Independent anatomical proxies

[Vorperian et al., Figure 1 and Table I](https://pmc.ncbi.nlm.nih.gov/articles/PMC3135757/) report lip thickness at the stomion, a curvilinear glottis-to-lip length VTL and a shorter horizontal length VT-H ending at the posterior pharyngeal wall. The back face of the lip differs from the incisor landmark. These are **ratios of published group means with unequal sample counts**. In Cohort IV, ages 15 through 19, using thickness as the numerator gives these results for midpoint V, nominal span 256, assuming no closer posterior class.

| Group and denominator | Lip / total, cm | q | V power in Sacral | Pass including competing peaks |
|---|---:|---:|---:|---|
| M, VTL | 1.47 / 17.04 | .0863 | 0.20% | no |
| F, VTL | 1.31 / 15.14 | .0865 | 0.22% | no |
| M, VT-H | 1.47 / 9.96 | .1476 | 59.54% | yes |
| F, VT-H | 1.31 / 9.44 | .1388 | 51.74% | no |

The last case passes at spans 128 and 384. Holding VTL fixed, reaching .130 alone requires an additional 7.45 or 6.58 mm respectively. In earlier cohorts, all six full ratios remain below .105. A horizontal denominator can change the V result. It also changes what “throat” means.

### Independent speaking controls

Use the [USC contour extraction](aperture.py) and [existing timing controls](wall_stats.py) described in [PLACE](PLACE.md). Across 84 runs, 80 contain eligible tokens. Select the nearest upper-lip point to the lower lip, draw a straight segment to the front of the traced hard palate, and divide by the entire sampled upper path including that segment, the arch, the oral face of the velum and the posterior wall. Neither incisor edge nor glottis is labeled directly. The selected upper-lip point can also move with closure. This is a complementary proxy.

There are 230 P/B/M tokens from 13 speakers. At recorded consonant midpoints the gap is smaller than its flanking vowel average in 90.4% of tokens. P/T/K-based calibration raises this to 97.0%. Every speaker has a positive median decrease on both clocks. Compute a median q within each person and an equal-weight mean across people. Percentile intervals use 5,000 resamples of speakers.

| Clock | Mean q | 95% resampling interval | Range of speaker medians | Tokens > .130 | Mean V power | Largest speaker V power |
|---|---:|---:|---:|---:|---:|---:|
| Recorded | .08772 | .08039–.09498 | .06457–.11347 | 5 | 3.46% | 23.01% |
| Calibrated | .08792 | .07979–.09690 | .06593–.12425 | 8 | 4.80% | 36.31% |

Power here averages the 256-span midpoint predictions using **each speaker’s** q with no closer posterior site. Feeding the single recorded group mean to the model instead gives 0.30% and no direct time in Sacral. The difference reflects the nonlinear transform. All 13 midpoint predictions pass Root for L and fail Sacral for V. Across the sampled minimum lip gap, flanking vowels, separate P/B/M, F and V, three vowels and two repeats, no speaker median exceeds .130 under either clock. Individual tokens do exceed it. The .088 exclusion for arbitrary interior weights applies to the two point estimates of group means. It does not extend to their intervals or every speaker.


## Can sensory spacing rescue the result?

A possible alternative to length is the number of perceptually distinguishable steps along a path. For a local spatial threshold δ, this would involve integrating `ds/δ(s)`. As an exploratory two-segment approximation, use a lip threshold anteriorly and a midpalate threshold everywhere posteriorly. Let `k = δposterior/δlip`. Then

`q′ = kq / (1−q+kq)`.

This is a sensitivity test. Oral thresholds come from surfaces, whereas the physical lengths include empty air. Extending midpalate acuity down the throat is an unsupported extrapolation. Equal original posterior thirds remain equal. The assumption about the V midpoint stays unchanged. The recorded q requires `k > 1.554` to clear the .130 exclusion and `k ≈ 3.47` to match the ordinal quarter. For the French /a,ɑ/ ratio these values are about 1.90 and 4.23.

[Calhoun et al., Table II](https://onlinelibrary.wiley.com/doi/pdfdirect/10.1288/00005537-199202000-00001#page=3) give two-point thresholds in mm for [60 adults](https://pubmed.ncbi.nlm.nih.gov/1738279/). Compare the pooled values and the youngest group, ages 20–34. A different [grating-orientation experiment](https://pubmed.ncbi.nlm.nih.gov/7991127/) gives tongue and lip thresholds in 15 young adults. Keep comparisons within each method. Do not interpret a threshold for resolving two points as a rating of felt intensity.

| Threshold ratio | k | Effective q′ at recorded mean | VTL M / F hits | VT-H M / F hits |
|---|---:|---:|---:|---:|
| Unweighted | 1 | .088 | 3 / 3 | 4 / 3 |
| Midpalate / upper lip pooled, 4.3 / 2.9 | 1.48 | .125 | 3 / 3 | **5 / 5** |
| Midpalate / lower lip pooled, 4.3 / 3.6 | 1.19 | .103 | 3 / 3 | 4 / 4 |
| Midpalate / upper lip young, 3.6 / 2.1 | 1.71 | .142 | 4 / 4 | **5 / 5** |
| Midpalate / lower lip young, 3.6 / 2.8 | 1.29 | .110 | 3 / 3 | 4 / 4 |
| Grating tongue / lip, .58 / .51 | 1.14 | .099 | 3 / 3 | 4 / 4 |

Counts use the nominal span and the two Cohort IV physical ratios for each denominator. Only the two **upper** lip ratios applied to the **horizontal** denominator recover five across all three carrier resolutions for both groups. The pooled effective fractions in these two cases are .204 and .193. The youngest group gives .229 and .216. These measurements come from distinct populations. Both choices still require equal posterior thirds, and both fail the Brow test. A comparison with the Hindi contact result is instructive. One third of `VT-H − lip thickness` is 28.3 or 27.1 mm, while the Hindi trill’s measured first row was 7 mm. These measurements use different speakers, languages and paths. There is no independent confirmation for placing R a third of the way back. Lower-lip acuity is especially relevant to a labiodental, and that substitution loses a match. Selecting upper lip, a shortened tract, and equal posterior steps after seeing the result cannot establish the joint model.

A useful independent test would measure the incisor, both lips, contact geometry and spatial thresholds at several locations **in the same speakers**, with their chosen realization of the Sanskrit sounds. Specify the reference, path endpoints, how to combine active and passive surfaces, and interpolation of missing thresholds before scoring. Estimate the ruler using unrelated articulations. Test onset, open vowel and nasal ending separately to check whether any initial location can persist. Then assess a full seven-region prediction on new speakers. Those are distinct questions from assessing where a practitioner feels a sound.

## How to check the Fourier exclusions

For N equal steps, let `t=j/N`, `j=0,…,N−1`. The cosine path is `h=m−w cos(πt)`. The complex carrier amplitude is `A=√2 sin(πt)[h(1−h)]^(1/4)`. Its phase integrates `32 + B h` cycles by the trapezoid rule, with `B = 128, 256, 384`. Write Z for the DFT divided by N. Use N = 1024 as in [the instrument](../instrument.ts), with N = 4096 as a convergence check.

**A closer posterior site.** Its path stays in `[ε,h*]` for `h*=ε+.95Q` and `q≤Q`. Unwrap every frequency outside bins `32,…,32+B/4−1` into `k=32+B/4−N,…,31`. Set

`a=π(32+Bε−k)/N` and `c=π(32+B h*−k)/N`.

For `Q≤.20`, the demodulated unit phasors `u_j` have nondecreasing phase increments Δ in `[2a,2c]⊂(0,2π)`. In any contiguous sum substitute

`u_j = (u_j−u_{j+1})(1+i cot(Δ_j/2))/2`.

Summation by parts bounds the magnitude by the two endpoint norms plus the total variation of the coefficient. If α and β are the actual first and last half-increments, this is `(csc α+csc β+cot α−cot β)/2 ≤ (cot(a/2)+tan(c/2))/2`. The superlevel sets of A are intervals. Indeed, in the coordinate `(1−cos(πt))/2` the amplitude is a product of positive powers of nonnegative affine factors, hence log-concave in the interior. Integrating the contiguous-sum estimate over amplitude levels costs at most max A. Parseval gives `Σ|Z|² ≥ √[ε(1−ε)]` and `max A² ≤ 2√[h*(1−h*)]`. Thus sum the squared bounds divided by N² and multiply by `2√[h*(1−h*)/(ε(1−ε))]`. At Q=.20 the fraction outside the first quarter is bounded above by .2771, .1411 and .0952 respectively for N=1024. More than half the total lies in the first quarter, which also precludes a retained majority above it.

**V between D and B.** Here `m=ε+.475q(λ+.5)` and `w=.2375q`. At a parameter box center compute the norm of the in-band non-Sacral coefficients minus the norm of the Sacral coefficients, normalized by the full center norm. Positive means V lacks majority. Bound changes in m and w over the box by `δm, δw` from their monotone endpoints.

* The relative amplitude error is at most `exp(10(δm+δw))−1` from differentiating `log[h(1−h)]/4` over the inset interval.
* Rotate each carrier to match phase at the midpoint. The phase error is at most `2πB[δm |t−.5| + δw (1−sin(πt)) cot(π/(2N))/(2N)]`, by summing the trapezoidal cosines exactly.
* Add the relative amplitude bound to the RMS phase bound weighted by the center A². Multiply by √2 for the two orthogonal frequency subsets. By Parseval and the triangle inequality this bounds the possible decrease in the norm difference in units of the fixed center norm.

Bisect until every center margin exceeds its error bound by more than `10⁻⁷`. The midpoint cover of `0≤q≤.130` needs 27, 33 and 65 leaves. The two-parameter cover of `0≤q≤.088, 0≤λ≤1` using the continuous formulas needs 129, 392 and 1,075. The smallest residual exceeds .000125 at both N values. The endpoint formulas here are **one-sided limits**, with exact mergers evaluated separately. At N=1024 a local V majority crossing is bracketed near q=.13287, .13700, .13292 at the midpoint, and near .08992, .09266, .08996 approaching the lip. No global monotonicity is assumed.

These are geometric inequalities with double-precision numerical evaluation. This implementation does not use outward-rounded interval arithmetic. Check the included direct DFT comparison (maximum absolute error below `2×10⁻¹⁴` here), independent box corner tests and seven TypeScript control spectra (maximum normalized error below `2×10⁻¹⁵` here). A change of dynamics, interval construction, landmark positions, projected distance or carrier needs a new calculation.
