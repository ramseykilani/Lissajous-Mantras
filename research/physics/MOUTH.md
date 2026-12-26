# Can a shorter shared range rescue a measured dental scale?

## Plan of 26 December 2026, before this calculation

[The full-range check](DENTAL.md) excluded a local rule with a dental-to-lip fraction q at or below .130 and a midpoint labiodental. But if every sound, including Om, occupies the same shorter common axis, its starting offset could put Vaṃ farther up without any change to a single phoneme. The [.25 class ruler, drawing and broad endpoint experiment](RESCALE.md), its first 256-interval results and the earlier sensitivity to [seated references](BODY.md) are already known. This is an exploratory check of that loophole. No finding here supplies a measured interoceptive height.

**Keep everything else fixed.** Take the existing Local model with midpoint boundaries, cosine progress, zero contribution from the live motion, and the usual .025 inset. Repeat with no inset, already promising in the seated study. One set of places applies to the entire inventory. On the ruler with origin at D take labials at distance q, labiodentals at q/2 and posterior points R, Y and H. Merge equal distances. Set the outer edges half a neighboring interval beyond the extreme places and clip to [0,1] before applying any inset. Given the local trajectory h, evaluate h′ = a + (b−a)h with its **unchanged original area** and re-integrate the phase. Use all 4,656 ascending whole-percent pairs of width at least five percent. Om is the same rising curve across the same pair of heights. Compare full travel separately. The 63 Om ranges that enter all seven Studio regions are the primary subset. A silent endpoint alone does not enter a region.

* **Physical lengths.** Use the q estimates from [dental.py](dental.py) and the recorded and calibrated [MRI summaries](../results/empiricalSupplement.json). Primary values are the [French /a,ɑ/ read-off](https://www.isca-archive.org/interspeech_2013/maeda13_interspeech.pdf#page=4), both [Vorperian Table I](https://pmc.ncbi.nlm.nih.gov/articles/PMC3135757/#T1) oldest-group means using full tract length, and the [USC](PLACE.md) recorded lip-closure proxy. Repeat for the French vowel groups, the /a,ɑ/ read-off limits, horizontal denominators, calibrated closure times and extrema of the per-person medians. Give the three posterior intervals equal lengths by default. Compare the same six tactile assumptions as in [the sensory check](DENTAL.md#can-sensory-spacing-rescue-the-result) for each main scale and the horizontal denominators. Keep the .25 control and both versions of the owner’s drawing.
* **Independent posterior checks.** In the same 230 lip closures use the upper contour built by [aperture.py](aperture.py). Measure arc length from lips to front of hard palate, its back, end of oral face of the velum and the last traced wall point. Take componentwise medians per person then average people. Keep the first segment as q. For R and Y use centers of the respective hard and soft surfaces and separately their posterior ends. Keep H at the end of the wall. These geometric proxies extrapolate the class labels in the illustration. Neither precise consonant contact nor a glottal position follows from them. Compare both clocks. Use the observed hard and soft proportions to redistribute the independent q estimates as a sensitivity.
* **Oral controls.** [Dixit 1999, pp. 439–440](https://www.internationalphoneticassociation.org/icphs-proceedings/ICPhS1999/papers/p14_0439.pdf#page=1) places the postalveolar zone at rows 7–9. Its middle row is about 19 mm from the incisor edge given a 5 mm offset and 2 mm spacing. Contrast this R proxy with the 7 mm leading row in [one Hindi speaker's /a/ context](https://www.internationalphoneticassociation.org/icphs-proceedings/ICPhS2003/papers/p15_1879.pdf#page=2). For the latter also move L to its observed 7 mm. Compare locating Y halfway along or at the far end of the anterior oral distance from incisors to the vertical through the glottis. From the same Vorperian table these distances are 61.0 and 60.8 mm for M and F. Use both the full and horizontal denominators. These distinct studies, speakers and directions cannot jointly define a tract. The controls ask whether a close-to-dental R or limited palatal extent challenges an apparent match.
* **Scoring.** All five must have smaller travel than Om, over half their retained power in their intended regions and every bin within 1% of maximum in those regions. Report each of 128, 256 and 384 carrier intervals and the same-pair intersection. For the separate Brow probe the proposed rule is place alone, so Śaṃ equals Yaṃ and Ṣaṃ equals Raṃ, independent of endpoints. Verify the equality directly. For the upper sweep reading, require crossing all seven and center, majority of area and majority of retained power of the ending in Brow. Separately check near-maximum bins. Use equal thirds, both [estimated changes](ONSET.md), 5/11, one half, two thirds and the complete pass. Compare the same passing endpoints on both [seated mean guides](BODY.md), also shifting their base by 2.13 cm. Neither the guides nor any successes generate trajectories.
* **Robustness.** Where the model appears to work, require simultaneous success at the same endpoints on the other sources and check all available one-point neighbor changes of both limits. Keep successes on a guide separate from those robust to switching guides. If a primary geometry fails throughout the 63 cases, try to bound the entire continuous set a ≤ .09, b ≥ .9375 under the same assumptions. Check an analytic or conservative norm bound against direct transforms. Report any inconclusive cases as such.

The recitations are hypothetical. The speech measurements here concern positions and scales for **other** tasks. The common scale, oral interpolation, persistence and timing are separate assumptions. Discovering an endpoint pair by trying the possible answers cannot verify any of them.

## Follow-up planned after the first measured fit

The wall midpoints gave five correct lower spectra on some seven-crossing intervals, including **5–95%**, at all three native carrier resolutions. The other measured options and the 63-point outcome are known. The following follow-ups test weaknesses of that result. Selecting those endpoints from these outcomes is calibration. No prior physical evidence identifies them.

1. **Individual and repeated controls.** Recompute each person's wall proportions from the same bilabials without averaging across people. Compare both clocks, both repetitions, each flanking vowel separately and P, B, M separately. Score the 63 seven-crossing intervals for each, including 5–95 separately. Compare the number of people with any success, at the same interval, at both repetitions on that interval and in all three vowel contexts on that interval. Repeat for group means on the two separate repetitions. The conditions are sensitivity checks on reused data. No participant has contributed a felt report.
2. **Challenge the artwork.** The illustration labels the palatal region at the soft palate and retroflex at hard palate. The chart illustrates vowels. Our transfer to consonants is deliberately a hypothesis. A [different Sanskrit pronunciation guide](https://learnsanskrit.org/sounds/consonants/other/) puts y and ś at the hard palate. Compare Y at the rear hard-palate point with R kept at its center, then R and Y at centers of the two hard-palate halves. Keep H at the last wall point. Also try locating H at the soft-palate midpoint as in the same guide’s treatment of h. Preserve the original wall denominator. As an observed comparison, use [the earlier aperture data](PLACE.md) in the **other** English sounds /l v ɹ j h/ and SH. Compare the predicted sites with the normalized coordinates of greatest actual narrowing relative to the flanking vowel aperture. Repeat with absolute gap reduction and minimum gap. Fit no scale. Check PALATE versus VELUM frequencies and measure how often the two possible Y locations each come closer. The comparison sounds are imperfect, and the English pharyngeal track cannot identify a laryngeal source.
3. **Refinement.** Test 1,024, 2,048 and 4,096 time steps, native frequencies and 16 times as dense, at all three carrier scales on the five promising endpoint pairs. Compare with the rest of the 63 for the lower criteria. Score both upper readings on the same interval. Also compare the moving trajectory's **area** in the assigned regions by integrating between exact crossings. Keep fractional power and absolute physical frequency separate.

## Findings and scope

**The best-supported result here is a conditional fit in the Studio coordinate system.** A wall ruler calculated from other speech tasks gives five smaller sweeps that agree with the five lower regions for several shared Om ranges. The final third of Om has most of its area and retained power in Brow, and Om enters Crown before disappearing. A stricter Brow peak test fails across resolutions. No independently localized seventh sound has been inferred. The independent measurements constrain the geometry. They leave the endpoints, the translation from mouth to body, the interpretation of each class and the persistence of an opening consonant unresolved.

### Independent source of the wall ruler

The [USC contour dataset and annotations](https://zenodo.org/records/18931763) and [underlying MRI study](https://www.nature.com/articles/s41597-021-00976-x) supply measurements for speech. [PLACE](PLACE.md) describes the matched English VCV subset, timing checks and limits of the data. The wall estimate uses **only 230 P/B/M midpoints from 13 people**. The six comparison consonants and the body regions never enter the wall estimate. The second clock uses [P/T/K calibration](wall_stats.py). Both clocks and all numbers below reuse this sample. A successful prediction of a plotted region is distinct from a recorded report of feeling anything there.

Reconstruct an upper path using [the aperture geometry](aperture.py). Start at the upper lip nearest the lower lip. Connect the front and back of the traced hard palate, the front and inferior end of the oral side of the velum, then the posterior wall from the point nearest that end. Include the straight joins. The last traced wall point defines unit length. The sampled path uses 24 hard-palate, 12 velar and 16 posterior wall points. For each landmark divide cumulative length by the total in that frame. Take the median of each coordinate per person and then average the 13 vectors with equal weights. This gives `W = [q, h, s, v, 1]`.

| Clock | Front hard q | Back hard h | Front soft s | End oral soft v | Last wall |
|---|---:|---:|---:|---:|---:|
| Recorded | .0877158389 | .4178372506 | .4369800755 | .6576931569 | 1 |
| Calibrated | .0879192533 | .4212009402 | .4381558401 | .6587075865 | 1 |

The class coordinates from throat toward lips are `[0, 1−(s+v)/2, 1−(q+h)/2, 1−q, 1]`. On the recorded clock these are `[0, .4526633838, .74722345525, .9122841611, 1]`. The [Python preset](mouth.py) derives them directly from W. The proposed labiodental lies halfway between the dental and labial positions. Absolute distances from the dental coordinate give `[0, q/2, (h−q)/2, (s+v)/2−q, 1−q]` for L, V, R, Y and H. Keep the labial point at distance q when constructing boundaries. This is the interpretation called **recorded-center**. The midpoint construction is an assumption transferred from the chart. The end of a wall track cannot establish a glottal source.

### How much agreement is there?

For recorded-center with .025 inset, the five lower tests pass on 6, 7 and 7 of the 63 crossing ranges at 256, 128 and 384 intervals respectively. Their intersection is **4–94, 4–95, 4–96, 5–94 and 5–95%**. The full 0–100% pass fails. No point has all of its one-percentage-point neighbors in that intersection. A last-third Brow center, majority of area and majority of retained power retain these five matches. Requiring every near-peak bin of this same segment to be in Brow leaves none in the intersection. Counting the tail of Om as Brow is a different test from asking for a separate Brow seed. Under place alone Śaṃ shares Yaṃ's entire spectrum and Ṣaṃ shares Raṃ's, so neither can retain a distinct majority in Brow while those lower assignments also pass.

Here is **5–95%**, a selected example, using 1,024 time steps and 256 carrier intervals. Power fractions are relative to retained Fourier power. Area fractions integrate the unmodified oval between exact region crossings. The final row uses the last third of rising Om with a sharp time cut. The dimensionless peaks are positions on the display.

| Sweep | Compared region | Peak | Power in region | Area in region |
|---|---|---:|---:|---:|
| Laṃ | Root | .0820 | 97.65% | 96.78% |
| Vaṃ | Sacral | .1172 | 98.56% | 100.00% |
| Raṃ | Navel | .2695 | 62.41% | 60.88% |
| Yaṃ | Heart | .4961 | 69.52% | 70.31% |
| Haṃ | Throat | .7656 | 54.91% | 55.11% |
| Om ending | Brow | .7852 | 68.05% | 66.67% |

Brow begins at .7875. The largest bin of this ending is still on the Throat side of that boundary. Entry into Crown means movement through that region at nonzero area. It does not imply a Crown peak, nor a specific felt endpoint.

The time and frequency refinement covers all 63 crossing ranges, three time grids, three carrier scales and native or 16-fold interpolated spectra. **Four** ranges survive every lower test, the Brow majority reading and the lower area majorities together, namely 4–95, 4–96, 5–94 and 5–95%. None survives every Brow peak check. Direct DFT checks at every fourth frequency for the five 5–95% lower sweeps differ by less than 4 × 10⁻¹⁵ in power from the native transforms. Splitting the cosine passes at the region boundaries and increasing Gaussian quadrature from 32 to 64 nodes changes the lower area fractions by less than 10⁻¹⁴. [DENSITY](DENSITY.md) considers another way to measure this sensitivity.

### Individual anatomy and repetitions

These comparisons use the same three native carrier scales and the recorded-center construction on each person's own median landmarks, then on the equal-weight average of those landmarks. Each row has 13 people. “Any” counts people whose geometry works somewhere among the 63 crossing intervals. “Best shared” is the largest number who pass at any single common pair. “Mean pairs” counts qualifying ranges for the group-average landmarks. In joint rows, require the same person and the same range to work in each indicated subset. The group column intersects range sets of the separate subset means.

| Clock and subset | Any | Best shared | At 5–95 | Mean pairs |
|---|---:|---:|---:|---:|
| Recorded, all | 8 | 7 | 7 | 5 |
| First repetition | 10 | 8 | 6 | 6 |
| Second repetition | 8 | 7 | 6 | 5 |
| Both repetitions | 7 | 7 | 4 | 4 |
| All three vowels | 7 | 7 | 1 | 3 |
| All of P, B, M | 7 | 7 | 2 | 4 |
| Calibrated, all | 9 | 7 | 3 | 6 |
| Both calibrated repetitions | 8 | 7 | 5 | 5 |
| All three calibrated vowels | 6 | 6 | 2 | 3 |
| All of calibrated P, B, M | 7 | 7 | 2 | 4 |
| Both clocks, all | 8 | 7 | 3 | — |

The group means at 5–95 pass on both clocks, both repetitions, all vowels and all three bilabial subsets. At that same range the individual result survives **both clocks for 3 of 13 people**, and all three separately estimated recorded vowel contexts for **1 of 13**. These numbers measure the behavior of a mathematical rule under changes in its input geometry. They cannot be read as numbers of people who would feel a given mantra at a given location.

### Does the proposed Y site predict actual narrowing?

Use comparison sounds outside the P/B/M wall estimate. At the midpoint of English /j/, the tracked site with greatest relative narrowing lies on one of the two hard-palate sections in **68 of 74 tokens** and the oral velum in **2 of 74**. For /a/ context only the counts are 22 and 1 out of 24. The calibrated clock gives 64 and 6 of 74. Absolute narrowing gives 61 and 2 on the recorded clock, and minimum absolute gap gives 66 and 6. The remaining tokens favor other sites. The [location calculation](wall_stats.py) compares the consonant gap with the mean of its two vowel gaps, using the tooth-to-lip midpoint when the selected site is labiodental.

| Comparison | L | V | R | Y | H | SH |
|---|---:|---:|---:|---:|---:|---:|
| Proposed distance | .000 | .044 | .165 | .460 | .912 | .460 |
| Recorded relative narrowing | .028 | .083 | .068 | .114 | .312 | .068 |
| Calibrated relative narrowing | .037 | .091 | .090 | .127 | .310 | .069 |

Entries are distances from the front hard-palate proxy in total wall units. For relative narrowing on the recorded clock the mean absolute error of the proposed Y site across speaker medians is .345, against .216 for the back hard-palate site. **Zero of 13** medians are closer to the proposed site. With absolute narrowing one is closer, with minimum gap zero. This challenges the transfer from the illustration to consonants even though it helps the plotted spectra. English sounds, especially the rhotic and /h/, have substantial limits as Sanskrit controls. A more direct check needs independently measured gestures in the intended language and reading.

### Continuous endpoint check for equal posterior thirds

The first four physical q proxies with equal posterior thirds give zero qualifying seven-crossing pairs at the native settings with the usual inset. At 256 intervals their largest Haṃ shares over those 63 ranges are 39.42% for French /a,ɑ/, 43.45% and 43.53% for the two full-length ratios, and 43.87% for the recorded proxy. Substituting the posterior ends of the measured surfaces for their centers also fails at the usual inset. Its maximum Haṃ share at 256 intervals is 49.98%.

The code tests whether a missed non-integer pair could change the equal-thirds result. Fix the local H trajectory x, original weight w, time grid and carrier span B. Write `V(t)` for the trapezoidal integral of x through t and `U(t)=t−V(t)`. Apart from the fixed offset the phase is `2πB(aU+bV)`. For a rectangle of endpoint half-widths δa and δb a constant phase shift allows both U and V to be centered by their w-weighted means. The RMS change in the complex signal divided by its original RMS is at most

`2πB [δa sd_w(U) + δb sd_w(V)]`.

This follows from the triangle inequality and `|exp(iθ)−1| ≤ |θ|`. Parseval transfers the bound to the normalized DFT. For the gap between the outside-Throat and inside-Throat norms within the retained band, use √2 times this bound because the two projections are disjoint. If the center gap divided by the original RMS exceeds that correction plus 10⁻⁷, a strict Throat majority is impossible anywhere inside the rectangle. Otherwise split the larger contributing side. Start from `[0,.09] × [.9375,1]`, including the limits of all seven-crossing pairs. A negative center gap identifies a counterexample for this one condition. Any unresolved box prevents an exclusion claim. The calculation uses double precision and checks representative spectra against the ordinary transform. It supplies a numerical enclosure under fixed sampling assumptions.

### Reproduction and remaining verification

Use the Studio export read by [scoring.py](scoring.py) and the bundled [aggregate measurements](../results/empiricalSupplement.json). From the project root run `python research/physics/mouth.py`. The script writes `mouth.json` in the external cache and needs no raw participant files for the shared-range scan. The output includes `preset.classPositions`, `groups.usual`, `groups.zero`, `observed`, `sensitivity.refinement` and `exclusions`. Check `combined` in the duration order printed in `durations`, with the majority reading first and the stricter peak reading second. `anatomical` requires Studio and **both** unshifted seated guides. `offset` adds both shifted guides. `alternatives` reports each seated guide separately.

For independent verification of the raw measurement step, use the optional cached contour and timing inputs described in [PLACE](PLACE.md) and run `python research/physics/mouth.py --check-contours`. This reads those files locally, rebuilds the wall coordinates, recomputes speaker and repetition counts and checks the comparison-site summaries. It writes no person-level results. Running the source-only scan alone copies these checked aggregates into the report.

The contour verification and standalone refinement succeeded. The renewed full scan was stopped to release the local computer. **Regenerate the report before using it for all 101 geometries.** The earlier 95-geometry cache predates the hard-palate and velar-H variants and the corrected intersection of the two seated guides. Verify those variants, the complete aligned-guide and duration tables, and all 24 entries of `exclusions` in the fresh output before drawing further conclusions from them.
