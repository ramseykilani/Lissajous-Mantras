# How close is close?

Exploratory sensitivity recorded after the joint scoring, the common-motion checks and the peak and ordered-band results. The owner asked about **closeness**. A hard 50% threshold or a zone edge could hide an otherwise good prediction. Retain the original result and examine continuous distances and milder definitions. Keep every candidate and the full set of seven regions. Om remains a rising reference with free endpoints. This is a test of predicted curves. No body data are inferred here.

## Rules before evaluating these statistics

Use the 45,012 distinct height plus area predictions on the standard 256-interval grid. Include both consonantal readings for Brow separately. Leave Om full for this test. Its role is the upper bound on length and the path covering all seven regions. Do not ask a broad Om to have a unique maximum.

* Normalize whole-pass power on that grid. Compute the difference between expected height and target, the worst displacement among bins within 1% of the strongest, and the mean absolute distance of **all** the power from the target. The latter is the one-dimensional Wasserstein distance to unit mass at that landmark. Units are fractions of the seated drawing. The uniform reference is the same statistic on 257 equal powers. Compare the concentration gain over that reference, and the sign of the worst gain.
* Count ordered centroids, ordered raw maxima, nearest peak region ignoring competition, all competing bins in the correct region, region with the most power, shorter extent, no spill, and power thresholds of 1/7, 1/4, 1/3, 1/2 and 2/3. Count cases within 2.5, 5, 7.5, 10, 12.5 and 15 percentage points on each continuous statistic. Report the minimum possible **worst** error across the search for each criterion separately. These optimistic values allow choice after seeing expected destinations. They are lower bounds on the worst error of a rule picked independently out of this family.
* When two sounds share a place and therefore exactly the same power distribution, the triangle inequality implies that at least one mean absolute distance is at least half the separation of the two targets. For slightly different distributions, subtract the Wasserstein distance between the two spectra before halving. Compare those bounds to direct errors. This protects against dismissing a near match based on rounding.
* Independently estimate how much of the actual curve lies in the intended region. Use unweighted elapsed time and area-weighted time separately. Compare order, majority and whole-path confinement with the frequency results. Sample uniform time with half weight at the limits for the occupancy calculation. Keep a continuous-path test of containment via extrema.
* Check summary counts against the original calculation. Recompute the best frontier values at all three carrier resolutions, with no parameter changes. Include historical and current equations in a separate four-way comparison. Use spelling and timing alternatives from the separate upper experiment. A failure here is specific to the specified family and representation.

## Outcome

On Studio’s 256-interval transform, the threshold-free scores reproduce the primary conclusion. Smaller errors are better. The minimax values are fractions of total height expressed here in **percentage points**. For each column we optimistically take the best setting for that column across all 45,012 predictions. This is a bound on what this family can achieve on these known cases. The winners are not a single transferable recipe.

| Simultaneous targets | Closest raw maxima, worst error | Closest competing maxima | Closest centroids | Closest whole power, mean absolute distance |
|---|---:|---:|---:|---:|
| Root through Throat | 4.33 | 5.08 | 4.92 | 5.54 |
| Include Śaṃ at Brow | 16.80 | 16.80 | 16.80 | 16.81 |
| Include Ṣaṃ at Brow | 27.77 | 27.77 | 28.82 | 28.82 |

For the reference local rule the whole-power errors are 5.67, 3.66, 4.22, 5.87 and 5.53 points for the first five, then 37.50 for Śaṃ or 58.08 for Ṣaṃ. With identical power at Heart and Brow the lower bound for at least one of the two errors is (87.5 − 54)/2 = 16.75 points. Navel and Brow similarly imply 27.75 points. The error remains large even with access to the desired answers. Some settings mix in the shared trajectory, so the general bound uses the measured pair distance as well.

| Criterion in all five | Settings at 256 intervals |
|---|---:|
| Every whole excursion shorter than full Om | 42,680 |
| Strictly ordered power centroids | 4,325 |
| Strictly ordered tallest bins | 3,327 |
| Every raw peak in its region | 131 |
| Every bin within 1% of each peak in its region | 118 |
| Assigned region has most in-band power | 252 |
| More than half of elapsed time there | 63 |
| More than half of integrated area there | 131 |
| Original joint rule | 38 |
| Entire path inside it | 0 |

These criteria overlap. No six-onset case with either sibilant gave even strictly ordered centroids at any of the three resolutions. The largest attainable **minimum** assigned share at 256 was 85.11% for five, 35.14% with Śaṃ and 16.06% with Ṣaṃ. Small changes in the chosen threshold cannot explain the gap. A different model with a way to distinguish articulations remains a separate question.

[Code](graded.py) uses the same blinded-to-markers forward calculation as [sweeps.py](sweeps.py). It checks all 945,252 individual predictions against the pair bounds where applicable. Its counts and shares at the main resolution are cross-checked against the prior grid, and [unit tests](test_core.py) compare its distance calculations with SciPy. Recompute with `python graded.py` after `sweeps.py`. Full counts for all thresholds and for 60 reading alternatives are in `graded.json` in the external calculation folder.
