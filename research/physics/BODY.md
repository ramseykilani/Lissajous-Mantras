# Does the placement of the body landmarks change the result?

**A change of body ruler leaves a real conditional match.** Five of the earlier 45,012 distinct predictions put the first five sounds in the desired regions across a large range of marker positions at all 18 numerical settings. On the same rulers a full Om with a one-third final phase visits all seven and puts most of that final phase in Brow. [The timing test](#how-broad-is-the-timing-result) weakens this match under other documented instructions. The weakest lower target keeps **62.61%** of its power and the weakest final-third result keeps **54.23%** on full travel. Neither result identifies the physical origin of the effect.

All five use the same equally spaced oral classes, distance from teeth, midpoint for a labiodental, bisectors, a persistent interval and zero inset. A different choice of body geometry cannot by itself explain why these oral assumptions should hold. [The anatomical contact check](DENTAL.md) challenges their interpretation as ordinary distances. The alternative reading with a separate Brow seed fails throughout the tested family.

## What the independent profiles change

The first two external rulers use ratios of means from a [seated anthropometric survey](https://mreed.umtri.umich.edu/mreed/downloads/anthro/ansur/Gordon_1989.pdf#page=327). Two positions are still conventional midpoints and two use proxies for internal landmarks. Measurements of seated geometry cannot specify the locations of sensations.

| Ruler | Lower belly | Navel | Chest | Throat | Brow | Root upper edge |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Studio | 18.00% | 32.00% | 54.00% | 70.00% | 87.50% | 9.00% |
| Survey, women | 13.36% | 26.71% | 46.60% | 69.68% | 89.64% | 6.68% |
| Survey, men | 12.84% | 25.67% | 47.49% | 69.94% | 89.47% | 6.42% |

Root and Crown stay at 0 and 1. The next table gives **power in the target** at the usual 256 intervals on the same fixed Local setting as the [lab](../README.md), with its original 2.5% margins. Each of the first five also puts every near-maximum bin in the indicated region. No live Studio seed passes on any of these three rulers.

| Ruler | Laṃ | Vaṃ | Raṃ | Yaṃ | Haṃ | Śaṃ or Ṣaṃ at Brow | Last third of Om at Brow |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Studio | 99.9% | 98.1% | 81.6% | 84.4% | 78.2% | <0.1% | 63.6% |
| Survey, women | 74.4% | 99.1% | 95.2% | 89.5% | 82.0% | <0.1% | 65.0% |
| Survey, men | 66.2% | 95.9% | 95.4% | 92.5% | 83.6% | <0.1% | 63.1% |

**The origin matters most for Laṃ.** With all other survey landmarks fixed, the original Local example requires a lower-belly mark above 12.5% and below the navel for a pass across all three carrier resolutions. Throat can be anywhere between the notch and chin for the ordinary equal-thirds reading. The stricter Om peak check needs Throat no higher than 70.26% or 70.42% on the two profiles respectively. At the [first spoken estimate](ONSET.md), 25/64 of the pass, an ordinary regional majority returns only at low throat settings up to 66.61% and 66.78%. At 27/64 it never returns. Tests with the outer eye instead of glabella also retain a majority at equal thirds and lose it at both spoken estimates under the fixed midpoint rule.

Keep the lower-belly midpoint convention and raise the origin by x centimeters from the seat. If H is seated height and N seated navel height in centimeters, the upper boundary for Root becomes (N−x)/(4(H−x)). At 128 or 256 carrier intervals the highest near-maximum Laṃ bin is 1/16. That bin stays in Root only when **x < (4N−H)/3**. A shift of 1.947 cm for the women’s mean profile or 0.817 cm for the men’s is already sufficient to lose it. Even one reported standard deviation of change in a single measurement can reverse this verdict. All 128 corners of the much smaller rounding ranges preserve the five lower passes in both groups.

## What survives the larger challenge

The counts retain the **same** assignment across every check in a row. They concern distinct motions. The 11 survivors from the final row all pass the final-third Om near-peak test as well on those rulers at the native spacings. For either reading of a separate Sham the total passing count is zero in every row.

| Required rulers on full travel | Lower five at 128 | At 256 | At 384 | Pass all three |
| --- | ---: | ---: | ---: | ---: |
| Studio | 43 | 38 | 31 | 27 |
| Survey, women | 37 | 32 | 32 | 28 |
| Survey, men | 42 | 32 | 32 | 28 |
| Both survey profiles | 34 | 28 | 30 | 26 |
| Both plus Studio | 22 | 22 | 19 | 19 |
| Both plus Studio and **every** origin shift from 0 to 2.13 cm for both | 15 | 17 | 11 | 11 |

Each survivor faces 18 further checks with both time sample counts, three frequency spans and three interpolation factors. Five survive. Now let the five internal landmarks vary **independently and continuously** across the ranges below, computed from both groups with simultaneous measurement shifts up to one standard deviation in each of six dimensions, all base shifts and Studio. Including all combinations deliberately permits unrealized anatomies.

| Lowest to highest landmark | Lower belly | Navel | Chest | Throat | Brow |
| --- | ---: | ---: | ---: | ---: | ---: |
| Percentage | 10.67–18.00 | 21.34–32.00 | 40.24–54.00 | 66.15–72.79 | 87.50–90.82 |

The same five pass on this enlarged set of rulers. Each power entry below is the **minimum** across the enlarged continuum and all numerical settings for that column. Motion uses `h = L+(R−L)H(t)` in each oral cell, `A = 2r²√(h(1−h))`. [The clocks](sweeps.py) are a half cosine, cubic smoothstep (minimum acceleration) or quintic smoothstep (minimum jerk) with their stated endpoint conditions. The cubic smoothstep differs from the rejected delayed release clock.

| Signature in sweep cache | Radius r | Clock H | Laṃ | Vaṃ | Raṃ | Yaṃ | Haṃ |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| 7 | sin πt | Half cosine | 84.1% | 79.5% | 63.6% | 66.1% | 62.6% |
| 4275 | sin πt | Minimum acceleration | 85.4% | 80.8% | 64.6% | 66.8% | 62.9% |
| 12811 | sin² πt | Half cosine | 90.6% | 87.5% | 70.5% | 71.0% | 64.7% |
| 17079 | sin² πt | Minimum acceleration | 91.5% | 88.6% | 71.5% | 71.9% | 65.1% |
| 21347 | sin² πt | Minimum jerk | 86.3% | 82.6% | 66.2% | 67.9% | 63.3% |

Each keeps every lower near-maximum bin in place. All five merge Yaṃ with Śaṃ and Raṃ with Ṣaṃ, making the separate Brow reading impossible. On the continuous marker box the last third of Om has **at least 54.41% area** in Brow. Only the uninterpolated 128-interval result retains the strict near-peak condition everywhere, at each of the two time samplings.

## How broad is the timing result?

The full rising path with equal thirds places the area center of the last third at **87.5%**. That identity is specific to the display marker. Even if the lower-belly marker can be anywhere below the navel, every Om entering all seven has final-third area center below 89.17% on the women’s mean profile and 89.11% on the men’s. The brow between the eyebrows is at 89.64% and 89.47%, respectively. The full sweep would need a final phase of approximately 30.09% or 30.35% of its duration for an exact match to these markers. These are calculated coincidences, with no reason to prescribe either timing. An approximate regional match is much less restrictive.

**On the two unshifted survey profiles and Studio together**, 42 of the 4,656 integer endpoint pairs enter all seven. All 42 pass the equal-third majority conditions across all three carrier spacings, including the original Local five. The stricter last-third peak condition across all three guides retains 20 of 42 at 256 intervals and 8 of 42 across all spacings. At 25/64 duration, one pair gives a majority in all three guides at each spacing, but the pair differs by spacing. There is no common one. No longer duration among the seven preselected timings succeeds.

**Across the enlarged independent marker ranges**, 30 pairs still enter every region on every admissible ruler. They start from 0–5% and end at 96–100%. Test all 1,024 durations for each. The five robust lower predictions stay on their original scale and remain shorter than each such Om. Require both sample rates and all three frequency spans together. Interpolation of peaks is a separate check in the previous section.

| Criterion | Full travel | All 30 placements together |
| --- | --- | --- |
| Majority of area in Brow | 236–357 | 242–357 |
| Also majority of integer-bin power | 254–352 | 261–352 |
| Also the lower bound for continuously integrated power above half | 254–352 | 261–352 |
| Also every near-maximum integer bin in Brow | 255–268, 273–286, 305–326 | 261–266, 283–286 |

Numbers are inclusive counts at the 1,024-sample reference rate. The common majority interval is **25.49–34.38%** of a pass. At equal thirds, all 30 keep at least 53.39% of their final-phase power in Brow by the integer bins and at least 54.35% by continuous integration. None keeps the stricter peak for every allowed marker placement and spacing. The actual one-third cut selects the same samples as 341/1024 at both the 1,024 and 2,048 sample rates. At 25/64 and 27/64, even the most favorable of these 30 endpoint choices cannot sustain a majority on every ruler.

**What can be said about individual variation?** A result for a ratio of means need not hold within every person. For example, on full travel the 27/64 duration allows a Brow area majority only if `S−M+(2q−1)H < 0` with S the seated notch height, M the head-top to chin distance and q the fraction of travel left in the tail. The means and standard deviations alone imply that at most 10.12% of the women’s rows and 8.97% of the men’s rows can meet this inequality under the fixed midpoint convention. Even if every person chose their own full-seven endpoints, the ceilings are 46.86% and 40.13%. These loose upper bounds use the group data conditionally, without assuming normality or uncorrelated traits. They are neither measurements of matching individuals nor population estimates of sensation.

## Why the continuum checks work

### Intervals of marker values

* In the two-free-marker test, moving the lower-belly point x changes only the first two boundaries. Moving the throat point T changes only the fourth and fifth. No target depends on both. For each adjacent fixed marker p and B frequency intervals, every change in the bin assignment occurs at `2k/B−p`. Score all transition points and an interior point of each intervening interval. Include the exact thresholds for the area and center conditions. Nearest-marker ties belong to the higher region.
* With a common origin shift x, the moving boundaries have form `(u−vx)/(H−x)`. They move down with increasing x. Compare them with each bin height w at `x=(u−wH)/(v−w)` for v ≠ w. Coincidence with a bin assigns it to the same side as an infinitesimal increase in x. Check the endpoints separately. In the model grid a necessary condition for a five-way pass is that one actual maximum be in each desired region. Use this to filter by the exported peak positions, then re-transform every possible survivor. Of 45,012 predictions, 622, 580 and 586 required a second transform at the three spacings. The original Studio masks are checked for agreement.
* The broader test uses intervals for all five interior landmarks. For a fixed central marker y its smallest possible target region has both neighbors as close as the allowed ranges permit. Write p for the maximum allowed lower neighbor, r for the minimum upper neighbor. For Root use p=y=0. The region becomes `[L,R) = [(p+y)/2,(r+y)/2)`. Its width w = (r−p)/2 stays fixed as y moves. A peak must lie in the intersection of these intervals to survive across all y. For **power**, summing only the intersection can underestimate the minimum.
* On a lattice with B intervals the retained bin indices run from i = ceil(BL) through j−1 where j = ceil(BR). Sweep every integer i between the first and last possible values. At that i, the smallest possible j is `max(ceil(B Rmin), i+floor(Bw))`, with Rmin evaluated at the lowest y. Indeed `i−1 < BL ≤ i`. When i first becomes possible, L is either at its lowest allowed value or arbitrarily close above (i−1)/B. Thus the formula holds even at integer spacings with tied bins. For each i subtract the two cumulative-power sums. The least share across i is the exact worst case under these marker bounds. [body.py](body.py) also checks the start and end indices by explicit enumeration of every cell between successive crossings. It uses rational endpoints for this arithmetic.
* For continuous band integration divide each moving center’s range into 32 equal subintervals [u,v]. For any y there, the target contains `[(p+v)/2,(r+u)/2)`. Integrate this common part with [the lag kernel](DURATION.md#integral-and-numerical-checks) and use the smallest share as a lower bound. The five stable predictions retain **at least 62.91%** in every lower region over all these checks. The integral uses the sampled signal and continuous frequency.

### Area, timing and uncertainty

Use [the uniform area per unit height](DIRECT.md). In normalized coordinates with Throat T, Brow B and Crown 1, the Brow interval is `[(T+B)/2,(1+B)/2)`. Its width is (1−T)/2 independently of B. Consider its overlap with Om’s tail, a uniform height interval ending at b in Crown and of width `q(b−a)`. The **exact majority condition** is

`2b−1−B < q(b−a) < 1−T`.

The first inequality ensures less than half the tail extends beyond Brow. The second requires Brow to be wide enough. Together they suffice whether the tail starts inside or below Brow. Any interval containing more than half a uniform distribution also contains its midpoint. The area-center condition therefore supplies no extra independent evidence here. Minimum B and maximum T give the joint test over the enlarged marker box.

For exact area-center equality with a glabella marker B, the highest attainable center approaches `1−q(1−N/(2H))/2` and the lowest approaches `(1+B)(1−q/2)/2`, by sending a or b toward the limiting boundaries allowed by entry into every region. With a free lower-belly position the possible q are strictly between `2(1−B)/(1+B)` and `2(1−B)/(1−N/(2H))`. The corresponding duration intervals are about 21.45–32.54% and 21.63–32.71% for the two mean profiles.

For the conditional row bound above let X be the linear expression that must be negative. Allowing any seven-region sweep subtracts `q(G+N/2)` from X since `b−a > 1−G/(2H)−N/(4H)`. Compute a lower bound μ on the mean of X with 0.005 cm rounding allowances. Bound its standard deviation by σ, the sum of each absolute coefficient times the corresponding reported SD plus 0.005 cm. This is the triangle inequality even with correlated measurements. For a uniformly selected row and μ positive, the fraction with X ≤ 0 is at most `σ²/(σ²+μ²)`. To see this, the expectation of `(X−mean(X)−t)²` is at most σ²+t². Every X ≤ 0 contributes at least (μ+t)². Substitute t = σ²/μ. This calculation requires the survey summaries to refer to the same rows.

## Reproduction

Run [the core comparison](REPRODUCE.md) or run `python body.py` after the Studio export and `python sweeps.py`. Allow roughly 15 seconds for this additional check on the reference machine. Only `body.json` is written to the external cache. `examples` contains the fixed-model scores, `free` the free-marker intervals, `checks` the sensitivity bounds, `placements` the endpoint tests on fixed survey rulers, `grid` the setting counts, and `grid.dense` the interpolation, uncertainty-box and timing tests. Tail arrays follow the order in `durations`. No participant-level records or new guide settings are added to Studio.

## Plan recorded before scoring on the external rulers

The project’s [seven heights](../../HYPOTHESIS.md#are-the-outer-points-the-limits) are conventions on a seated drawing. [The earlier physical comparison](MECHANICS.md) used population sitting heights to check the wavelengths of a hypothetical vibrating column. This separate test asks what happens to the *same already generated signal* when we assign it regions based on independent estimates of seated anatomy. The published heights, candidate order, Local’s successes, measured timing alternatives and the anthropometric means are already known. This is an exploratory sensitivity test. It does not estimate the location of a chakra.

### Freeze reference positions independently of power

Use [Gordon et al., 1989, NATICK/TR-89/044](https://mreed.umtri.umich.edu/mreed/downloads/anthro/ansur/Gordon_1989.pdf), the 1988 survey of U.S. Army personnel. The 2,208 women and 1,774 men have different summaries. Examine each separately. The [University of Michigan data notes](https://mreed.umtri.umich.edu/mreed/downloads.html) caution against generalizing this sample. Divide **group means** by the group’s mean sitting height. Individual ratios or their uncertainty cannot be recovered by that division. All numbers in this table are centimeters, given as means with standard deviations in parentheses.

| Measure in the report | Women | Men | Use |
| --- | ---: | ---: | --- |
| [93 · sitting height](https://mreed.umtri.umich.edu/mreed/downloads/anthro/ansur/Gordon_1989.pdf#page=271) | 85.20 (3.49) | 91.39 (3.56) | Seat to crown, H |
| [121 · sitting navel](https://mreed.umtri.umich.edu/mreed/downloads/anthro/ansur/Gordon_1989.pdf#page=327) | 22.76 (1.51) | 23.46 (1.52) | Navel height |
| [D7 · sitting chest](https://mreed.umtri.umich.edu/mreed/downloads/anthro/ansur/Gordon_1989.pdf#page=369) | 39.70 (2.74) | 43.40 (2.45) | Heart level proxy |
| [D36 · sitting suprasternal notch](https://mreed.umtri.umich.edu/mreed/downloads/anthro/ansur/Gordon_1989.pdf#page=427) | 55.29 (2.59) | 59.65 (2.71) | Lower reference for Throat |
| [H30 · head top to bottom of chin](https://mreed.umtri.umich.edu/mreed/downloads/anthro/ansur/Gordon_1989.pdf#page=539) | 21.76 (0.85) | 23.20 (0.88) | Subtract from H for upper reference |
| [H19 · head top to glabella](https://mreed.umtri.umich.edu/mreed/downloads/anthro/ansur/Gordon_1989.pdf#page=517) | 8.83 (0.69) | 9.62 (0.73) | Subtract from H for Brow |
| [49 · sitting eye](https://mreed.umtri.umich.edu/mreed/downloads/anthro/ansur/Gordon_1989.pdf#page=183) | 73.87 (3.32) | 79.20 (3.42) | Alternate head reference |

**Assumptions.** Use the seat as a proxy for pelvic base, with the top of the head at 1. Choose the lower-belly landmark halfway from the seat to the navel because the lower belly lacks a single specified point here. Use the report’s bust or nipple level for the chest. This external mark does not locate the cardiac center. Both chest and notch were *derived* from standing heights and sitting height in the survey. For Throat use the midpoint between the notch and bottom of the chin. [Badran, Younes and Al Hadidi, 2004, pp. 62–64](https://www.eurjanat.com/v1/data/pdf/eja.04020061.pdf#page=2) studied a nearby midpoint from the submental point to the notch and identified a dependence on neck posture. Their endpoints and posture differ from these vertical distances. Use the point between the brows as the primary upper reference, and the outer eye corner as a sensitivity check. The measurements do not identify the site of a hum or the projected vertical distance in a cross-legged posture.

### Comparisons

1. Keep both the original published Studio path and the existing exploratory Local path. Use the same input data, invented carrier frequencies in cycles per pass, actual regions nearest the designated centers, upward ties, more than half of retained power, all bins within 1% of maximum and smaller excursion than full Om. Use the [reference implementation](scoring.py) with 1,024 time samples, 256 intervals and checks at 128 and 384. Compare the original Studio, equal-band and evenly spaced endpoint guides. The ruler never changes the signal.
2. Test the [two readings](RESCALE.md) on unchanged full-length rising Om. A uses the lower five, a separate Śaṃ or Ṣaṃ in Brow and entry of Om into all seven. B uses the lower five and entry of Om into all seven with the final portion centered at Brow by area and holding a majority there by area and by carrier power. Include the stricter near-peak condition separately. Start with equal thirds, then check 25/64, 27/64, 5/11, 1/2, 2/3 and the whole pass with the [same hard cut](DIRECT.md). The first two durations are [estimates from spoken exercises](ONSET.md). Also ask which of the 4,656 rising percent endpoint pairs, with other sounds fixed, enter all seven and meet those final-portion criteria on both primary rulers and Studio together. Keep changes to Om’s limits separate from changes to the guide.
3. Remove both midpoint conventions. Allow the lower-belly point anywhere strictly between base and navel and Throat anywhere from notch to chin, holding all other positions at each survey profile. Compute the exact ranges of placements *consistent* with success on full Om for every carrier resolution, including all-three agreement. Include every discrete change in bin assignment and all continuous changes in area majority or center. This calculation tests sensitivity. It cannot select a physical location. Check reported mean rounding at all ±0.005 cm corners. Report the effect of moving the base upward from the seat and of plausible individual variation separately, without assigning probabilities to unobserved combinations.
4. Keep location agreement, target power, area, entering a region and the location of a peak separate. Neither a passing nor a failing assignment can validate or reject a physiological mechanism. No change enters the instrument.

### Additional checks fixed after reading the tables, before scoring

* Use all independent ±0.005 cm rounding corners on all seven numbers and, separately, vary one dimension at a time by its reported standard deviation. Move the base from the seat toward the navel in 0.1 cm increments through 10 cm and recompute the two midpoints on each new ruler. These are stress tests. They are not estimates of the true height of the pelvic floor. Derive a continuous upper limit on how far the base can move before the Laṃ peak requirement fails.
* Write N for seated navel height, G for head top to glabella, and B = 1−G/H for the normalized glabella position. Om entering Root and Crown needs a starting height a below N/(2H) when the lower belly lies below the navel. Equal thirds give a final area center (a+7b)/8, with b ≤ 1. That center must be below 7/8 + N/(16H). Check if exact coincidence with B is possible independently of a fit to the entire region. Report how close it can come, and which durations permit exact coincidence.
* For any duration d write q = (1−cos πd)/2. The remaining area is uniform on an interval of length q(b−a). The entire Brow region has width (1−T)/2 for a normalized throat coordinate T and crown at 1. Thus a necessary condition for majority area is q(b−a) < 1−T. Evaluate this for the two survey profiles on full travel and on any travel entering all seven. As a secondary check, bound the fraction of *survey rows* that can pass such linear inequalities using the reported means, standard deviations and no assumed within-person covariance. This assumes all summaries refer to the same records with equal weighting. Widen for rounding. Give no distributional interpretation to the parameter settings.

### Follow-up after inspecting the fixed Local traces

The two mean profiles still gave a positive result at equal thirds. That result was sensitive to a shift of a centimeter or two at the first landmark. To put the scale of this sensitivity in context, [Sonenblum et al., 2020, Table 2](https://www.sciencedirect.com/science/article/pii/S0965206X19301172/pdf#page=4) measured seated tissue thickness at the apex of the ischium on flat foam. The reported average distances from skin to bone are 2.13 cm for six participants who did not use wheelchairs, and 1.53 and 0.95 cm in the two wheelchair groups. The combined average is 1.38 cm. Neither the skin nor the bony landmark measures the pelvic floor. Transfer all four group means as fixed offsets for both profiles, with no matching by person. Treat this solely as a check of the scale of the uncertainty about the lower reference.

Repeat the [45,012-prediction comparison](../SWEEPS.md) against these guides on **full** travel. Require the same prediction across the two survey summaries, across both summaries and Studio, and across the same three with every base shift between 0 and 2.13 cm in the survey summaries. Look for every change in which frequencies fall into which regions. Repeat all resolutions. Preserve the original tests of both upper readings. No geometric variant is selected for use in the instrument. This extension requires `sweeps.py` and its `comparisons.npz` in the cache before running `body.py`.

The first grid run left 11 distinct traces under the joint anatomical and resolution checks. Inspect all 11, then challenge **all** of them with 1,024 and 2,048 samples and frequency interpolation factors 1, 16 and 32 at the same three carrier spans. Preserve the same markers and entire continuum of shifts for both summaries. The stricter Om peak check previously failed at one or more interpolation settings on the Studio guide alone. Verify whether the lower five and the ordinary Om majority survive together. This is a robustness analysis of the finite family.

A follow-up after the finer check tests a more conservative range of body sizes. Let all six relevant primary dimensions vary jointly, each from one reported standard deviation below to one above its mean in its own group. Include every prior shift of the base between 0 and 2.13 cm. These boxes deliberately ignore correlations and may include unrealized shapes. Each normalized midpoint is a ratio of two affine expressions in these seven variables with positive denominator. Its extrema occur at the corners. Check that every corner has strictly ordered markers. For each sound, take the **intersection** of its assigned regions over both boxes and the Studio guide. If the intersection contains a majority and all near-maximum bins of that sound, the same is true on every ruler in the boxes. Conversely, one near-maximum bin outside the intersection witnesses failure on at least one ruler. Test the remaining 11 on the same 18 combinations of time samples, carrier span and interpolation. Keep majority power and peak failures separate. These bounds apply to a geometric stress test. They carry no population probability.

The first intersection bound certified only two lower settings. The lower bound on Brow power was 49.05%, leaving the Om verdict open. This prompted a sharper bound using the fact that the adjacent regions share a center. Test the **larger** box spanning the extrema of each normalized marker independently, including Studio and every jointly varied profile. Compute the least amount of power in each moving region across this continuum by sweeping one center at a time. The derivation is below. This second test uses the same motion, timing and earlier samples. It strengthens the arithmetic, with no change to the observed data.

### Timing and continuous-frequency follow-up

After the five settings passed the enlarged range of marker positions, apply the [1,024-mask procedure](DURATION.md) to the same range. Keep the five other sweeps fixed. Use all 4,656 pairs and retain only those entering every region for **every** marker assignment in the enlarged box. Check the conditions for all durations on the native and double time grid, using the same 128, 256 and 384 frequency spans. For discrete bins, use the exact worst case over the marker box and check the stronger peak criterion too. For continuous frequencies, subdivide the range of Brow positions into 32 equal intervals, then integrate only the frequency interval guaranteed inside Brow across each entire piece. This gives a conservative lower bound. Check all 11 lower candidates with the same integral bound separately. This calculation integrates power from the sampled signal. It cannot repair a misplaced unambiguous peak.
