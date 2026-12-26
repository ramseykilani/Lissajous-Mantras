# Does the fit single out the sounds?

**Result.** The local rule predicts the expected lower five and the same curves for 1,799 alternative sequences. It uniquely recovers the intended sequence when given its manner pattern. The wider search admits six narrow sweeps for alternative letters, including Paṃ, Vaṃ, Laṃ, Raṃ, Yaṃ and Haṃ. None of its six-position successes retains more than one of the five original bindings. This is a test of the simulated map. It cannot determine whether the alternatives feel alike.

## Plan recorded before the inventory search

This is a specificity diagnostic. It was designed after the earlier [sweep comparison](../SWEEPS.md), its known associations, its 120 permutations of the **same** first five sounds, and the five distinct reference spectra among 28 simple oral onsets. It is impossible to blind that history. The tests here ask what else those rules would predict, including which alternatives remain if one binding is hidden. No search result sets a model parameter.

* Use all 28 [oral comparison spellings](../probes.ts) with the same open vowel and nasal. Use the [Studio reading](../../PRONUNCIATION.md#bīja) through the existing parser. Recompute the complete location, motion and mixture grid in [paths.ts](../paths.ts) on this larger inventory. Reuse the carrier and strict local criterion. Verify the seven previously computed inputs against the existing numerical cache. Do not assume that two settings identical on the original probes give the same prediction for a labial stop.
* For each setting independently, count ordered assignments of distinct letters passing in Root through Throat and, separately, Root through Brow. Om stays the rising reference. No isolated peak substitutes for a pass. Use the Studio seven-region guide, default transform and the all-three-resolutions check. Include the other two guides as controls. Separate the reference rule, the entire family and the family members that pass the historical five. Report distinct passing assignments, with every assignment counted once even if multiple settings recover it. Count both the prespecified Śaṃ and Ṣaṃ readings. Also allow **any** remaining simple oral onset at Brow as an optimistic specificity test, never a recommendation. Descriptions with Kṣaṃ, a nasal vowel, Om at Brow, a letter collection or silence have [different hypotheses](../UPPER-SOURCES.md).
* Exact comparison sets include all oral letters, the 20 stops, the eight remaining letters, and the narrower manner pattern of the traditional sequence. For the latter, require one of the four semivowels in each of the first four slots and one of the four initials ś, ṣ, s, h in each following slot. Also compare assignments preserving the initial place **class** at each position while distinguishing the labiodental midpoint from labial stops. A control can act like a traditional seed. No untested non-seed is known to be a physiological negative.
* Hide one binding at a time. For each setting that correctly places the others, score the known sound in the hidden region. Separately count all letters still eligible there. Keep every such setting, without selecting the best one on the missing case. Examine the surviving distinct categorical predictions on the entire inventory as well as nominal settings. Include a comparison with the smallest possible set of disclosed bindings that forces the rest, if such a set exists. Facts about this finite hypothesis family carry no probability interpretation.
* For full Om, record the upper power and mark behavior separately. With the reference local rule also check every whole-percent Om placement with at least five points of span. Compare an independently placed Om, changing only the shortness check, with the same scale applied to all paths. Keep distinct the presence of a region in Om, the final M marker, and one short sweep passing there. Show broad low-to-high placements separately.

Cross-check product counts against explicit enumeration and the original permutations. Keep data temporary and tests offline. Reproduction uses the project’s Node and Python environments, the current [export](../export.mjs), [sweep cache](sweeps.py), and `python specificity.py`. Only `specificity.json` is written in the external cache.

## What the reference rule identifies

The default rule puts the expected five in order. It also predicts the same five curves for **1,799 other ordered choices**. In the table, every initial takes the same aṃ ending. Grouping follows the implementation’s place classes, including the shared throat class for velars and h. That numerical choice does not establish identical anatomy.

| Region | Eligible initials at all three resolutions | Number |
| --- | --- | ---: |
| Root | t, th, d, dh, l, s | 6 |
| Sacral | v [ʋ] | 1 |
| Navel | ṭ, ṭh, ḍ, ḍh, p, ph, b, bh, r, ṣ | 10 |
| Heart | c, ch, j, jh, y, ś | 6 |
| Throat | k, kh, g, gh, h | 5 |
| Brow | none | 0 |
| Crown | none among the 28 oral onsets | 0 |

The number of ordered assignments is the product 6 × 1 × 10 × 6 × 5 = 1,800. It is exact because a distribution can have more than half its power in at most one of the seven disjoint regions. **Vaṃ is the sole Sacral choice.** The refinement makes it the sole consonant with a place halfway between teeth and lips. The midpoint and the dental origin were already visible assumptions before this diagnostic.

Replacing l with t, r with ṭ or p, y with c and h with k yields **Taṃ, Vaṃ, Ṭaṃ, Caṃ, Kaṃ** at the same five positions. A direct challenge would compare laṃ and taṃ or yaṃ and śaṃ in the same recitation style. The reference predicts identical curves, even though their consonants differ. A repeatable difference in movement would refute that equality. A positive five-region match by itself leaves many such predictions untested.

This result has an important qualification. If the four lower positions must use the four semivowels once each and the fifth must use one of the four sounds ś, ṣ, s and h, there are only 4! × 4 = 96 possibilities. The reference selects exactly **one** of them, the target sequence. This extra condition preserves the traditional manner pattern that we already knew. Place-preserving controls give the opposite result. All 1,080 sequences that keep the five initial classes qualify. The remaining 720 also qualify by replacing the retroflex consonant with a labial stop, which lies equally far from the dental reference on this ordinal scale. The evidence for specificity depends on which information the question grants in advance.

## A continuous check beyond the finite grid

This extension was derived after planning the inventory test and seeing the earlier five-region fit. It covers a scalar score that is any monotone function of unsigned distance from a **single** oral reference. This includes arbitrary increasing recalibrations and arbitrary ordered region boundaries. It does not cover a score that also depends on manner, timing, amplitude or path shape in a way that changes the ordering. The finite grid separately checks several such alternatives.

Write T < P < R < D < V < L for the throat, palate, retroflex, dental, labiodental and lip coordinates. For a reference x denote distance by d(S) = |S−x|. The lower five in strictly increasing regions require

```text
d(D) < d(V) < d(R) < d(P) < d(T).
```

The first comparison puts x below (D+V)/2. The second puts x above (R+V)/2. The next two then hold automatically. Using a decreasing function of distance would reverse both constraints and make even the first three impossible. Measuring a signed displacement with a monotone scale also fails because D,V,R is neither ascending nor descending.

What could fall higher than T? Five distinct place classes are already occupied. For a sixth distinct region, the only remaining option is L. It needs x < (L+T)/2. Combining this with x > (R+V)/2 gives a strict necessary and sufficient condition for the **order** alone,

```text
R − T < L − V.
```

With the midpoint refinement V = (D+L)/2, the dental-to-lip interval would need to exceed **twice** the throat-to-retroflex interval. The ordinal scale and both measurements from the owner’s illustration give the opposite order. Without the refinement V coincides with L, leaving only five classes. Ś shares P and Ṣ shares R even if the lip gap were wide enough.

| Scale | Open interval for x from the first five | x required by lips above throat | (R−T)/(L−V) |
| --- | --- | --- | ---: |
| Class order | 0.6875 to 0.8125 | below 0.5 | 4.00 |
| Illustration, accumulated distance | 0.7400 to 0.8946 | below 0.5 | 7.83 |
| Illustration, horizontal | 0.7288 to 0.9224 | below 0.5 | 9.85 |

A successful sixth distinct place would need a ratio below one. The script checks every pairwise midpoint and one sample per intervening interval, including the two unbounded tails, with exact fractions of the exported decimal coordinates. All distance rankings are constant in each open interval. A deliberately distorted control with T,P,R,D,V,L = 0,0.1,0.2,0.3,0.65,1 permits x between 0.425 and 0.475. It demonstrates the scope of the bound. These are drawing coordinates or ordinal classes. No physical distance is inferred from the illustration.

### Would adding another oral contact solve it?

In [Studio’s inventory](../../src/phonetics/registry.ts), K and H share T. Ṣ and R share R. For any scalar oral position z between T and R, the absolute-value inequality gives

```text
|z − x| ≤ max(|T − x|, |R − x|) = |T − x|
```

whenever the five lower bindings are strictly ordered. Kṣaṃ therefore cannot pass **above** Haṃ by taking any intermediate position of its two consonants. The same ceiling applies to any average between their two distances or between their scalar scores. This part holds for arbitrary place spacing. On each of the three tested scales, L also fails to outrank T. The inequality then covers **every** z between T and L, including an oral-only treatment of labial U.

This argument does not restrict distinct nasal pathways, interaction terms, or timing effects on a whole-pass Fourier spectrum. A model that claims to distinguish an upper sound should provide an independent prediction from such additional information. [upper.py](upper.py) tests several concrete cluster trajectories under the actual spectral scoring rule.

## Does the wider search change the answer?

The 504 spatial settings, 11 gestures and 11 mixtures yield 60,984 nominal settings per resolution. This count includes repeated predictions. Each row below counts distinct **sequences**. A sequence qualifies when at least one setting fits every position. In the last column the same setting must pass all three resolutions. These columns count possibilities in the specified finite sets, without assuming traditions arose by chance.

| Required sequence | Possible | Reference at 256 | Any setting at 256 | Any one setting stable at 128, 256 and 384 |
| --- | ---: | ---: | ---: | ---: |
| First five, any oral letters | 11,793,600 | 1,800 | 13,560 | 13,464 |
| First five, only stops | 1,860,480 | 0 | 2,048 | 2,048 |
| First five, only non-stops | 6,720 | 8 | 24 | 24 |
| First five, four semivowels then one of ś, ṣ, s, h | 96 | 1 | 2 | 2 |
| Same five letters in any order | 120 | 1 | 3 | 3 |
| First six, any oral letters | 271,252,800 | 0 | 4,320 | 4,320 |
| First six, only non-stops | 20,160 | 0 | 0 | 0 |
| First six, four semivowels then two of ś, ṣ, s, h | 288 | 0 | 0 | 0 |

Searching the family instead of keeping the reference fixed admits 7.53 times as many five-letter sequences. Across the whole family the three successful permutations of the five seed initials are **L V R Y H**, **V L R Y H**, and **Y H R L V**. The last one breaks the four-semivowel condition. Among all five-letter passes, 4,012 share no onset with the traditional five. This union includes settings that fail the original test. The 38 settings that *do* pass it still admit 3,816 ordered sequences, 400 of them wholly disjoint from the original five. Requiring resolution stability leaves 27 settings, 3,528 alternatives including the original, and the same 400 disjoint sequences.

As a witness, the original five and **Saṃ, Paṃ, Ṣaṃ, Caṃ, Kaṃ** both pass at all three resolutions with the illustrated arc, coarse v, dental origin, ordinary orientation, 2.5% margins, nearest spacing, stronger taper, minimum acceleration and 10% Studio motion. This setting alone admits 600 sequences, 80 disjoint. This example was chosen after enumeration to illustrate ambiguity.

### A six-position positive control

Changing **only the reference from teeth to lips** in the default local rule produces six convincing narrow peaks. This numerical control was discovered after inspecting the counts. It makes no claim about which syllables a tradition prescribes. In the offline lab, choose Local, then set Reference to Lips under Model settings. Open the inventory to find Paṃ. It changes no chakra boundary, sound, clock or Om trajectory.

| Proposed position | Example | Peak | In-region power |
| --- | --- | ---: | ---: |
| Root | Paṃ | 6.25% | 99.90% |
| Sacral | Vaṃ | 15.23% | 98.05% |
| Navel | Laṃ | 29.69% | 81.62% |
| Heart | Raṃ | 50.00% | 84.45% |
| Throat | Yaṃ | 72.27% | 78.17% |
| Brow | Haṃ | 89.84% | 77.35% |

Every one of the 4 × 1 × 6 × 6 × 6 × 5 = 4,320 assignments admitted by this setting passes at all three resolutions. This one product exhausts the entire union of six-position solutions across the Studio-guide family, even at default resolution alone. Every such solution preserves exactly one of the five lower bindings, **Vaṃ at Sacral**. Conversely, with all five intended bindings retained, **none of the remaining 23 letters can qualify at Brow**. This failure cannot be blamed on too few available spectral regions or on the choice between the two sibilants.

### Sensitivity to the scoring guide

| Seven-region guide | Distinct categorical profiles at 256 | First-five assignments | Six-position assignments | Actual five and any Brow |
| --- | ---: | ---: | ---: | ---: |
| Studio | 3,050 | 13,560 | 4,320 | 0 |
| Equal bands | 3,137 | 5,408 | 4,320 | 0 |
| Even markers | 2,849 | 8,064 | 4,320 | 0 |

The counts for six agree in size across the three guides. This alone does not imply the same settings qualify. The lips example itself fails on equal bands. The guide has no effect on the simulated trajectories.

## Does the missing position follow from the others?

Treat a rule as consistent when it passes every disclosed position, then inspect the hidden one. The columns count nominal settings. The same settings can appear in multiple rows. A setting can give another onset the missing region even when it fails to give that region to the target. The table scores **which region the target receives**, separately from whether it is unique there.

| Hidden sound | Fit the other four | Correct region | Other qualifying region | No qualifying region | Also correct across all three resolutions, among survivors |
| --- | ---: | ---: | --- | ---: | ---: |
| Laṃ | 59 | 38 | 0 | 21 | 27 / 51 |
| Vaṃ | 71 | 38 | 18 Navel | 15 | 27 / 48 |
| Raṃ | 51 | 38 | 0 | 13 | 27 / 42 |
| Yaṃ | 39 | 38 | 0 | 1 | 27 / 28 |
| Haṃ | 98 | 38 | 42 Brow | 18 | 27 / 80 |

No proper subset of the five bindings forces the remainder throughout this family. Hiding Haṃ is particularly revealing. More settings predict it at Brow than at Throat when only the other four are disclosed. Even among all-resolution survivors, 40 put Haṃ at Brow. The number of settings per result depends on how the grid samples its assumptions. These counts are a constraint check. The original placements were already known when the family was designed.

For either six-consonant reading, hiding any one of the lower five still leaves **zero** settings that meet the other five including Brow. Hiding Brow leaves the familiar 38 or 27 and no recovery of either sibilant at Brow. This separates two different questions. A rule can be uncertain about a lower case without having the capacity to accommodate the extra upper case.

## What changing Om can and cannot do

For the reference rule, the 28 onsets collapse to five identical-curve groups. After any shared affine change of range each group still has one trajectory and at most one strict pass. **No choice of Om limits supplies a sixth distinct local winner in this rule.** This counting argument applies even if the limits vary continuously and the seven-region guide changes.

| Rising Om limits | Pairs | Five pass, change Om alone | Five pass, change all ranges |
| --- | ---: | ---: | ---: |
| All whole percentages with span ≥5 points | 4,656 | 3,003 | 57 |
| Bottom third to top third | 1,156 | 1,156 | 57 |
| Visits all seven | 63 | 63 | 28 |
| A at Root, U at Heart, M at Brow, then enters Crown | 20 | 20 | 12 |
| A at Root, U at Heart, M at Crown | 29 | 29 | 16 |

Rows overlap. The independent-range test only requires a shorter excursion. A local sweep can lie partly outside a shifted Om. The [containment test](ranges.py) asks a stricter question. The shared test recomputes the carrier after changing the heights while preserving ellipse areas. Allowing all 28 choices recovered no extra five-position placements in either test. With the full reference, M lies in Crown. Brow and Crown receive 14.90% and 6.24% of the whole-pass in-band carrier power, respectively, with the largest share in Heart. That is compatible with crossing both upper regions. Neither upper region receives a unique global maximum. A different tradition assigning both upper roles to aspects of one sweep would need its own prediction.

### Partial limits on the other successful settings

After the reference check, I applied one shared scale at each of the 4,656 placements to **all 38 settings that passed the five lower targets at full range**. Each combination was scored using the 256-interval Studio guide. A later calculation can be skipped when one required letter already fails. The script compares this shortcut against direct evaluation of all 28 sounds at ten regularly spaced pairs per setting.

* 1,471 of the 176,928 combinations retain the first five. The 107 different eligible placements all start in the bottom third and end in the top third.
* 798 combinations over 44 placements both preserve those five and visit all seven regions.
* Testing each of the remaining 23 oral onsets in every surviving combination gives **0 of 33,833** Brow matches. This conclusion applies to the tested conditional family. A setting that failed the original five at full span was excluded from this extension.
* The only pair retaining every one of the 38 original passes is 0–100%. This is a consequence of selecting the family at full span. It cannot establish the physical endpoints of Om.

## How much is caused by duplicate settings?

Collapsing all equal categorical predictions across the 28 sounds gives 3,050 profiles at default resolution. Six place all the first five sounds correctly. Four of 2,860 profiles pass in the all-resolution analysis. With duplicates collapsed, the numbers of default profiles that fit the other four when L, V, R, Y or H is hidden are 17, 15, 11, 7 and 13 respectively. The minimum number of disclosed bindings needed to force the full lower set remains five.

Of the 38 passing nominal settings, none makes Laṃ the only qualifying Root letter, Raṃ the only Navel letter or Yaṃ the only Heart letter. Vaṃ is alone at Sacral in 30 and Haṃ at Throat in three. A unique qualifying **region for each letter** does not imply a unique **letter for each region**.

The 28-onset run gave 388 distinct interval tuples after rounding to 12 decimal places, the same count as the earlier seven-probe run. It evaluated 3,233 distinct interval and live-trace pairs for each motion, mixture and resolution. All 28 local reference spectra agreed with the TypeScript baseline to within 1.1 × 10⁻¹⁵ in maximum bin-normalized error. For each guide the 1,280,664 combinations of spelling, nominal setting and resolution all agreed with the cached predictions on the seven original spellings. Together this gives 3,841,992 comparisons. These checks test implementation consistency.

## Audit notes

* [Vr̥ddhiḥ, chapter 1, §§3.2–3.3](https://prakrit.info/vrddhi/grammar/chapter-1/) describes the four approximants, the three sibilants and the distinct realization of voiced h. The comparison uses the [project’s openness classes](../../src/phonetics/registry.ts) to group ś, ṣ, s and h. It keeps the [IPA-based refinement](../paths.ts) for v. The discussion acknowledges variation in r and v, and treats h separately from the three sibilants. The numerical midpoint does not follow from that source.
* [specificity.py](specificity.py) builds the project’s TypeScript phonetic and gesture modules in memory using the installed esbuild package. It tests every onset with anusvāra, candrabindu and an explicit final m. IPA display hints can differ. All three spellings yielded the same heights, areas, traveled fractions and 504 interval placements **in this implementation**. No claim of identical pronunciation follows.
* The verifier computes exact rational midpoints from the guide and starts each region at the ceiling of its boundary times the number of carrier intervals. This caught a floating-point issue in a draft sensitivity check. At 384 intervals the fifth and eleventh twelfths belong to the upper region starting at bin 160 and bin 352. Rounding just the boundary had placed those starts one bin too high. Corrected [scoring.py](scoring.py) agrees with exact arithmetic for every bin of the three guides and three resolutions.
* For each setting, group the eligible onsets by region. The ordered assignments are exactly the Cartesian product. Take the set union of those products across settings. As a separate check, exhaustively enumerate all ordered non-stop tuples and intersect masks of compatible settings, including failed assignments. This verifies the same outcomes using a different counting order. The 6,720 and 20,160 control tuples include the traditional sequences. These possibilities within a finite comparison cannot stand in for independent observations.
* The output reports the number of nominal settings, distinct categorical predictions across all 28 sounds, and distinct assignments. A categorical prediction lists one passing region per onset or a single failure symbol. It can merge physically different trajectories. A stable prediction needs the **same** qualifying region at 128, 256 and 384 intervals. The hidden-region histograms put failure first, then Root through Crown. No new model was used to generate speech or to infer feeling from pressure.
* To check the 384-bin correction in isolation, place unit power in each bin in turn. For all three guides, compare the region selected by `scoring.classify` with `regions(np.arange(bins+1)/bins, guide)` and the integer intervals from `specificity.exact_starts`. Fine grids with padding 16 and 32 also agreed at every marker boundary. The separate enumeration and bit-mask checks use the original, unpadded carrier.
* I independently reran both concrete examples through the TypeScript [instrument](../instrument.ts). The stable groups agreed after evaluating 2 settings × 28 onsets × 3 resolutions. At 256 intervals the sampled maxima agreed exactly and the largest difference in any onset’s highest regional power share stayed below 1.2 × 10⁻¹⁵.

For a quick independent inspection, run the following in `research/physics` after the project export. This rebuilds both examples from the onset parser without running the entire grid.

```python
import specificity as audit

source = audit.inputs()
rows, labels, probes, cells, live = audit.parse(source)
examples = audit.diagnostic_examples(source, labels, probes, cells, live)
for name, result in examples.items():
    print(name, result["regions"], result["assignments"])
```
