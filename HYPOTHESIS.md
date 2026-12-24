# The continuous movement behind A–U–M

[Watch without letters](https://www.ramseykilani.ca/mantras/?view=sweep) · [Explore the mathematics](https://www.ramseykilani.ca/mantras/?view=fourier) · [Change the body range](https://www.ramseykilani.ca/mantras/?view=hypothesis) · [Test without hints](https://www.ramseykilani.ca/mantras/?view=test)

## What this project is for

The starting point is a first-person experience during meditation. It can happen entirely in the mind, with no audible voice. The question is how precisely we can describe something that may be ineffable, and whether the description can predict anything about the next experience.

Read the [owner’s account and decisions](PROJECT_INTENT.md) for the intended experience. The formulas here are a versioned proposal. When an equation and a new report disagree, record the discrepancy. Preserve the original prediction so that a revised rule can be tested against it.

Think of the letters as **pearls on a string**. A, U and M help you find your way along the string. The movement exists between them, and you can follow it with all three letters removed. The same distinction applies to a written mantra and an image of a deity. In the account that inspired this project, either can point toward an experience that exceeds the representation. A voice, a graph, this animation and even a proposed underlying frequency pattern are also maps.

We want the most objective map we can make. That means stating the rule in advance, reproducing the same motion from the same inputs, preserving reports of what actually happened and being willing to find that the map fails. A reconstruction can be exact while the proposed correspondence with the body is wrong.

- **Forward question.** If one rule describes A–U–M, does it also predict where you feel a different mantra?
- **Inverse question.** If you start with a felt movement, can the same rule suggest a sound that brings you back there?
- **Transfer question.** Does a prediction survive a change of pitch, a different spelling, silence in the room, or a shift from sounding the mantra to imagining it?

![A continuous sequence of filled ellipses. Area rises and falls while the shape coordinate falls and the proposed body height rises.](examples/aum-geometry.svg)

## The observation to preserve

Something appears very tall and narrow, opens through a circle, becomes very wide and thin and disappears. **The filled area represents the feeling.** At either limit there is no area. Both limits are the same silence. A vertical line and a horizontal line describe two ways of approaching that silence. Neither remains on the screen.

Each pass is continuous, including at the letters. Both limits have zero area. After a complete pass the player leaves a second of silence by default, adjustable in **Sound settings**. Setting it to zero joins adjacent passes immediately. The gap lies outside the normalized time, Fourier transform and observation window. A selected syllable has the same rule when repeated alone.

## What “frequency” means here

The working hypothesis is that a dimensionless pattern might be a useful common description across different expressions of the experience. The voice can have a pitch in hertz. A mental traversal requires no vocal pitch measurement. Changing the guide pitch or the duration leaves the normalized motion alone.

Four numbers can all be written between 0 and 1 while answering different questions.

| Quantity | Meaning |
| --- | --- |
| `t` | How far through this pass are we? |
| `s` | Where along the modeled continuum is the shape? |
| `h` | How far up the body is the prediction, measured from the base to the crown? |
| `k/N` | Where is a frequency component in the sampled Fourier transform, in cycles per sample? |

A set of positions on the continuum has no intrinsic timing, direction, amplitude or phase. One can assign a rule to fill those in. Different assignments can yield different movements. A Fourier representation becomes reversible once we specify what signal we encode and retain the complex coefficients. This is a proposal for a precise map. The existence of a unique underlying physical frequency remains an open question.

### A sweep that exists before the labels

The unmarked AUM traversal uses a single angle and a constant rate. The two numbers below are radii, measured in the same units on screen. The interior of the ellipse is filled.

```text
s(t) = 1 − t         0 ≤ t ≤ 1
α = πs/2
rₓ = cos α            rᵧ = sin α
rₓ² + rᵧ² = 1
relative area = 2rₓrᵧ = sin(πs) = sin(πt)
s = 2 atan2(rᵧ, rₓ) / π       when the shape is visible
```

The area is normalized by the largest circle’s area, π/2. Its derivative is zero at the circle. The motion through the circle continues at the same speed, `ds/dt = −1`. The height-to-width ratio falls from arbitrarily large to arbitrarily small and passes through 1 at the circle. The bounded coordinate avoids plotting infinity. Constant angular speed and the radius convention are the simplest choices we are testing.

### An exact two-component inverse

Area alone cannot distinguish a tall oval from the corresponding wide one. Encode area as the magnitude of a complex number and position as its angle. At zero magnitude, there is one origin with no angle or reported body position.

```text
z(t) = area(t) exp(iπ(½ − s(t)))
area = |z|                 s = ½ − arg(z)/π   for z ≠ 0 on this path
```

Substituting the full sweep gives an unusually simple result.

```text
z(t) = sin(πt) exp(iπ(t − ½))
     = ½ − ½ exp(2πit)
```

| Turns in one pass | Amplitude | Starting phase |
| ---: | ---: | ---: |
| 0 | ½ | 0 |
| 1 | ½ | π |

One component stays fixed. The second turns once. At the beginning they cancel, at the midpoint they align and at the end they cancel again. These two points, including their phases, synthesize the whole movement without any letters. Setting both phases to zero puts the largest area where silence used to be. The two components follow from this choice of encoding. They were not measured during meditation.

The [Fourier view](https://www.ramseykilani.ca/mantras/?view=fourier) applies the same encoding to any phrase. It samples `z(j/N)` for `N = 256` and `j = 0 … N−1`. The closing instant repeats the first and is counted once.

```text
C[k] = (1/N) Σⱼ z[j] exp(−2πijk/N)
z[j] =       Σₖ C[k] exp(+2πijk/N)
```

The two full-sweep frequencies are 0 and 1 **turns per pass**, or bins 0 and 1/256 **cycles per sample**. Bins above half the sampling rate encode negative turns. A full inverse recovers the sampled values up to floating-point error. It makes no claim about detail between samples in an arbitrary phrase. The screen lists components above 10⁻¹² in amplitude. The CSV includes all coefficients. The error is the root mean square distance between the complex samples and their reconstructions.

Inspect the shape recovered from the inverse. For a partial path with radius multiplier `ρ`, area is `ρ² sin(πs)`. Recover `ρ` by taking the square root of that ratio. A partial reconstruction can exceed the allowed range or fall outside the modeled half-plane. The inspector labels that case instead of fabricating a shape.

### Can two observations stand for OM?

Try [O and M only](https://www.ramseykilani.ca/mantras/?labels=om&view=fourier). The shorter reading has a linguistic motivation. [Sanskrit vowel combination](https://learnsanskrit.org/guide/core/vowel-combinations/) can merge a and u into o. The [Māṇḍūkya Upaniṣad, 8–12](https://www.franpritchett.com/00indciv/04upan/txt_mandukya_upan.html) reads Om through A, U and M and associates them with waking, dreaming and deep sleep. Neither source specifies the geometry.

OM gives two landmarks on the same sweep. Both Fourier terms are present at **both** marks and everywhere between. Suppose we already know the allowed frequencies are zero and one turn per pass. At the O marker take the complex shape `zO` at `tO = 0.25`. At M take `zM` at `tM = 0.975`. Both times follow from the articulation rule below. Solve the two equations for the two unknown complex coefficients.

```text
q(t) = exp(2πit)
C₁ = (zM − zO) / (q(tM) − q(tO))
C₀ = zO − C₁ q(tO)
z(t) = C₀ + C₁ q(t)
```

The result is exactly `C₀ = ½` and `C₁ = −½`. Any two distinct phases of this model suffice. Taking the two silent limits would fail because their phases in q coincide. Letters alone, two unlabelled heights, or two area values alone do not supply these data. The 256-sample transform independently checks which frequencies occur. The two-point fit is also checked between samples. Applying the same two-term assumption to literal ओम् fails. Its partial sweep starts near O. The spoken glide in Aim now predicts a full sweep, as explained below.

**OM** can label the full standalone sweep. The spelling **ओम्** or **/om/** asks for a trajectory starting near O. An Om inside a longer phrase starts on one rounded vowel. [Sound readings](SOUNDS.md) lists the landmarks.

### The six-syllable test

[Lotsawa House](https://www.lotsawahouse.org/tibetan-masters/mipham/six-syllable-avalokiteshvara) and [Khyentse Vision Project](https://www.khyentsevision.org/static/published-pdfs/D391_Six-Syllable_Mantra_Supplication_Sadhana.pdf#page=8) print the Sanskrit form and a Tibetan practice reading together. [Sanskrit phonetics](https://prakrit.info/vrddhi/grammar/chapter-1/) distinguishes the long rounded o [oː], the short a [ɐ] and the long ā [aː]. A nasal finish may affect the preceding vowel. Our bracketed cues describe one broad reading. Individual speakers and lineages vary.

| Reading | Six syllables | Vowel heights on the full scale |
| --- | --- | --- |
| [Sanskrit](https://www.ramseykilani.ca/mantras/?view=mani) | oṃ · ma · ṇi · pad · me · hūṃ | 25%, 2.5%, 12.5%, 2.5%, 6.25%, 50% |
| [Tibetan practice](https://www.ramseykilani.ca/mantras/?view=mani&reading=tibetan) | om · ma · ni · pe · mé · hung | 25%, 2.5%, 12.5%, 6.25%, 6.25%, 50% |

The source establishes the readings. **The percentages are predictions of our rule.** In Sanskrit, *ma* and *pad* have the same short a. The paths around those vowels differ because m and ṇ differ from p and d. In the second reading, *pe* has an e and no d. The [phonetic proxies](PRONUNCIATION.md) also use n and final ṅ [ŋ] for this reading. These choices are approximate. The current rule includes a lip correction, but duration, tone and the degree of nasalization remain outside the height formula. Such a mismatch is worth recording.

## How other sounds enter the experiment

The articulation table (`src/phonetics/registry.ts`) supplies a place value `L` from throat (0) to lips (1) and an openness value `P` from closed (0) to open (1). These are simplified categories. The table assigns every vowel the same openness. Treating its categories as evenly spaced numbers is an assumption.

A naming detail matters when reading the code. In the Studio implementation, `target.s` is the articulatory place **L**. The function `verticality(target)` produces the shape coordinate **s**. On the default body axis height is **1 − s**. In the [older Spectrum experiment](SPECTRUM.md), s indexed a different ordering. Substituting any of these quantities for another can reverse a prediction or change a pronunciation’s path.

Three reference gestures fix the affine rule for the Sanskrit inventory. An ideal open throat gives 1, open rounded lips give ½ and closed lips give 0. Keep each marker just inside the silent limits.

Sanskrit place already includes the lips for **u**, **o** and their relatives. Let **R₀** be the rounding this base category assumes. Let **R** be the lip gesture of the chosen reading. Unrounded has value 0, rounded 1. The contrast `R − R₀` avoids counting the base rounding twice. For the same tongue gesture, we hypothesize that moving toward rounding shifts the effective place toward the lips by one of the four intervals in our five-place scale.

```text
s = clamp((1 − L + P − 0.25 × (R − R₀)) / 2, 0.025, 0.975)
```

| Sound | L | P | s | Shape |
| --- | ---: | ---: | ---: | --- |
| A | 0 | 1 | 0.975 | About 25.45 times taller than wide |
| U | 1 | 1 | 0.5 | Circle |
| M | 1 | 0.05 | 0.025 | About 25.45 times wider than tall |
| I | 0.25 | 1 | 0.875 | Tall oval |
| O | 0.5 | 1 | 0.75 | Tall oval |
| K | 0 | 0 | 0.5 | Circle |

Neither the sign nor the factor 0.25 follows from AUM. They are new assumptions. The 2.5% inset is another choice, matched to half the registry's nasal opening. The same rule applies to the 60 original categories and the IPA refinements. A labial closure in m does not require rounding. U and a brief K still coincide at the circle. A closing hum written as ṃ coincides with m. If such pairs reliably feel different, the model discards information that matters.

A written phrase specifies landmarks along a candidate trajectory. In automatic timing the time between positions is proportional to their angular distance. Adding or removing an intermediate landmark on the same straight path changes neither its motion nor its area. Identical neighboring positions share a time. Separate cues help read them. A reversal can change direction without adding a hold.

**A moving nucleus.** [Sanskrit ai and au](https://prakrit.info/vrddhi/grammar/chapter-1/) glide from an open vowel toward i or u. We include those two gestures in the motion, passing the single compound marker on the way. This preserves syllable count and any time pin. It predicts a surprising equivalence. Spoken Aim traverses s = 0.975 → 0.9375 → 0.875 → 0.025 before reaching silence. AUM traverses 0.975 → 0.5 → 0.025. Both cover the whole arc in one direction at a constant rate, so their filled shapes agree at every time. The vowel cues and the moment of closure preparation differ. A perceived difference in the path itself would be evidence against this simplification.

To open and close a partial sweep, extend the initial and final directions by up to 0.025. At an interior end the radius goes to zero smoothly over the extension. A single fixed position opens and closes in place with `ρ = sin(πt)`. These are decisions about how to handle missing information. If a body draft supplies explicit times, those times take precedence.

## Mapping to the body and back

Let `V` and `H` be the proposed heights approached near s = 1 and s = 0. Body heights run from 0 at the base to 1 at the crown.

```text
height = H + s(V − H)
s      = (height − H) / (V − H)
```

The **shape** covers the entire interval by construction. The **body** can cover any chosen subinterval. Replacing height with its reflection leaves every shape and every Fourier coefficient unchanged. Articulation orders the gestures from opening through rounding to closure. To assign an upward or downward direction on a spine we need a separate observation or convention.

Fresh work uses the whole [upward scale](https://www.ramseykilani.ca/mantras/?range=full). With `V = 0` and `H = 1`, height equals `1 − s`. For a full straight sweep at constant angular speed, including AUM and the current Aim reading, this gives `height(t) = t` throughout. A, U and M land at **2.5%, 50% and 97.5%**. The O mark is at 25%. The 0% and 100% limits are silent. A shorter phrase uses its actual landmarks on this same scale without any per-word rescaling.

There is a reason to test ascent first. In [this translation of the Bhāgavata Purāṇa, 11.14.34](https://vedabase.io/en/library/sb/11/14/34/), the breath ascends to the heart and Om continues upward. The Sanskrit verse describes a continuous Om in the heart. The translation supplies detail about the base and distance. It gives no separate A, U and M heights. A [modern nāda exercise](https://www.devvratyoga.com/learning-resources/nadanusandhana/) and [Ramakrishna Math guidance](https://www.rkml.org/downloads/wm24may13.pdf#page=1) direct attention from the lower body through the middle toward the head. These are instructions for attention. A spontaneous report may differ.

The earlier [belly-to-head span](https://www.ramseykilani.ca/mantras/?range=chant) maps every s into 16–92%. That made the outer regions unreachable, even for AUM. It remains available explicitly. **Range** preserves the rising orientation and keeps the two limits at least five percentage points apart. Opening a descending design for editing keeps its extent and restores the upward hypothesis. Historical observations and saved originals keep their recorded ranges.

### Are the outer points the limits?

[Compare body maps](https://www.ramseykilani.ca/mantras/?view=maps) keeps a single moving height and displays the nearest marker in each column. The regions come from different traditions. Their exact positions and alignments on this seated drawing are our conventions. A shared height does not imply shared meaning.

| Guide | Regions on this drawing | Heights |
| --- | --- | --- |
| [Seven chakras](https://www.sahapedia.org/yogic-body) | Root, lower belly, navel, heart, throat, brow, crown | 0, 18, 32, 54, 70, 87.5, 100% |
| [Daoist dantian](https://www.goldenelixir.com/terms/dantian.html) | Lower abdomen, chest, head | 18, 54, 90% |
| [Hevajra wheels, Systems of Buddhist Tantra, p. 38](https://www.tibetanbuddhistencyclopedia.com/en/images/9/9c/Systems_of_Buddhist_Tantra.pdf#page=36) | Navel, heart, throat, head | 32, 54, 70, 90% |

The second chakra uses the project's lower-belly convention. The [historical account](https://www.sahapedia.org/yogic-body) locates svādhiṣṭhāna at the genitals and describes traditions in which the crown center is beyond the body. Our second marker coincides with the lower dantian only by design.

Previously we drew seven equal bins at their midpoints. The first and last dots were at 1/14 and 13/14, about 7% and 93%. A full traversal passed both dots while staying in bounds. The named chakra guide now puts Root at 0 and Crown at 1. The other guides can have empty space outside their named markers. For each named guide, the bar at a marker sums the distribution nearest it. The trajectory never snaps to a marker.

**∞** removes the categories. The motion stays continuous. A finite plot uses 256 samples on the same pelvic-floor-to-crown axis. Increasing resolution by itself tells us nothing about extending that axis. Some traditions do work beyond these landmarks. One [reading of Vijñāna Bhairava 29–30](https://hareesh.org/blog/2022/12/3/vijana-bhairava-tantra-verse-28-the-central-channel-rhcdg) describes an ascent twelve finger-widths above the crown. A [modern Śaiva glossary](https://www.himalayanacademy.com/media/books/saiva-dharma-shastras/web/glossary.html) describes lower centers down to the feet. These are distinct teachings. Neither specifies both limits of a universal infinite scale for Om.

### Visible light as a guide to height

Studio uses the same height `h = H + s(V − H)` for the rising plot, the body marker and the watercolor. This display convention assigns equal changes of optical frequency to equal changes in height. No center name or guide enters the calculation. The [limits of visibility vary](https://cie.co.at/eilvterm/17-21-003). We use the [380–780 nm interval](https://cie.co.at/publications/cie-disk-d002-rel-13) and the [vacuum speed of light](https://physics.nist.gov/cuu/Constants/Value/c.html).

```text
c       = 299792.458 nm · THz
f(h)    = c / 780 + h (c / 380 − c / 780)     in THz
λ(h)    = c / f(h)                             in nm
```

The frequency midpoint is 586.6 THz, or 511.0 nm. A scale linear in wavelength would give 580 nm there. Two low centers can both appear red and two high centers violet. The [earlier Spectrum model](SPECTRUM.md) keeps its own linear wavelength scale.

[Optics](src/math/optics.ts) interpolates the [CIE 1931 2° color matching functions](https://www.cie.co.at/datatable/cie-1931-colour-matching-functions-2-degree-observer) at this wavelength. [Studio](src/studio/light.ts) uses the resulting hue in Oklab with [CSS Color 4 conversions](https://www.w3.org/TR/css-color-4/#color-conversion-code). The renderer adjusts lightness and limits chroma to fit sRGB while keeping the paper grain legible. The THz and nm readouts describe the ideal spectral sample. Display pixels approximate its appearance. Voice pitch, Fourier frequency and a person's report remain independent.

**Check the assignment.** In the full sweep U is a circle at 0.500. Heart is nearby at 0.540, or 602.8 THz. Switch to the dantian guide or remove all names. The circle must keep the 0.500 color. Now try the 16–92% range. U is still a circle but moves to 0.540 and takes the previous Heart color. Returning to any given height in reverse must reproduce its color. Both zero-area limits remain empty. The independent ruler can sample them. To check whether the colors influence a reported path, compare fresh reports from silent passes with the height colors, fixed vermilion and all visual hints hidden.

### Does Mu go the other way?

[Compare Mu](https://www.ramseykilani.ca/mantras/?view=mu) with AUM and its exact time reverse. For [Zen Mu](https://www.mountaincloud.org/shukman-case-1-gateless-gate-joshus-dog-mu/), the nearest short Sanskrit form is मु. [Japanese vowel descriptions](https://ielp.ehe.osu.edu/files/2025/09/IPA_Japanese.pdf#page=3) allow lip compression or an unrounded realization. [Sanskrit u](https://vishvasa.github.io/sanskrit/vyAkaraNam/whitney/06_Chapter_II_PRONUNCIATION/) is rounded. We retain the same base gesture and vary only R. Compression and protrusion are distinct movements, so putting compression halfway along this scale is an experimental choice.

| Selected reading | R | s at the vowel | Full-axis height | Fraction of AUM retraced |
| --- | ---: | ---: | ---: | ---: |
| Japanese 無 [mɯᵝ], compressed | 0.5 | 0.5625 | 43.75% | 56.58% |
| Japanese [mɯ], unrounded | 0 | 0.625 | 37.5% | 63.16% |
| Sanskrit मु [mu], rounded | 1 | 0.5 | 50% | 50% |

The denominator is the marked AUM span, 0.975 − 0.025. Divide the distance from m to the vowel by that span. These fractions describe distance along s, excluding the two fades. None reaches O at 0.75 or A at 0.975. AUM's orientation on the body remains an independent hypothesis.

See the [complete pronunciation audit](PRONUNCIATION.md) for the selected readings, approximation limits and sources.

### From the body back to words

The inverse recovers a continuous coordinate within the chosen limits. Finding words is a second, approximate step. The sound inventory is finite and many gestures coincide. The editor chooses the nearest position with feeling as a tie-breaker. **Fit one seed** searches allowed sequences for two or three ordered targets, minimizing squared height error weighted by squared intensity. Several can tie. Some targets are unreachable. This search and the inverse Fourier transform answer different questions.

The body bars accumulate the filled area over time in 256 spatial samples. Grouping into 3 or 7 bands leaves the path unchanged. The ink follows the exact predicted height between samples. The guide uses a separate voice model. Its power follows the area at constant articulatory strength. The pitch, color and body assignments are projections and do not measure an internal physical signal.

## How to challenge the hypothesis

A way to distinguish a calculation from an observation is to state what could change your mind before you look at the prediction.

| Trial | Prediction under the current rule | What would call the rule into question |
| --- | --- | --- |
| AUM with three, two or no labels | The encoded path is identical. | A change in the rendered path points to an implementation error. A change in felt movement with the same path suggests that the labels themselves matter to the person. |
| AUM and Aim with the selected final hum | The vowel gestures differ, but their full sweeps coincide. | A repeatable difference in a freshly drawn path suggests the scalar coordinate or timing rule loses information. |
| Mu with a compressed vowel | The vowel lands at 43.75% on the full axis. The unadjusted rule predicts 50%. | Equal or smaller errors for the unadjusted rule give no reason to prefer the added lip term for those trials. |
| A target path and a fitted sequence | The fitted spelling recovers the model’s predicted positions, allowing ties. | A fresh report can miss even a mathematically exact fit. That challenges the body mapping, independently of the search algorithm. |

1. Open **Test without hints**. Try a mantra in your mind or aloud before looking at a prediction. You can record the condition, a drawing, individual positions, no sensation or a note. No microphone is needed.
2. For a drawing, move from left to right. The stroke width represents one pass. Studio resamples the drawing at 129 equally spaced boundaries and compares height at the midpoints of 128 intervals. This gives one trial. It preserves the drawn order and relative timing without weighting fast and slow pointer events differently.
3. Compare the mean absolute gap in body-height percentage points with a constant guess at the chosen range’s midpoint. A smaller gap is closer. A reversal, a systematic mismatch or a midpoint that performs just as well can weaken the model. Unfelt and skipped responses stay distinct and do not enter height averages.
4. **Which body range fits better?** tests both rising ranges and their still midpoints against the same report. If you fit a range from individual A and M positions, the slope is `(feltA − feltM)/(sA − sM)`. Solve for the intercept and clip to the body. U is held out. Without clipping it should land halfway between A and M. Reports with a descending or near-flat fit remain valid observations. They do not become new rising ranges.
5. When a lip correction changes the prediction, Studio compares the mean absolute error with and without that correction. Only affected, numerically marked sounds contribute to the mark comparison. Each free drawing is one trial. Both paths use the same body range and automatic timing rule. Fixed-time body drafts are excluded from the drawing comparison. Skips and absence of sensation supply no height. No parameter is trained on the result.
6. Repeat on other days. Compare mental and voiced trials. **My observations** keeps drawings and individual marks separate and retains earlier predictions. Results labeled **Before lip rounding** keep their original values.
7. To test the other direction, send a drawing to **Body → Mantra**. Up to seven editable points approximate the drawing. Save the full observation first if you want to keep it. Try the suggested sound, then make a new report. A good mathematical fit to your request does not guarantee a matching experience.

A person can remember a drawing or intended target. Hiding the immediate prediction reduces one cue. It cannot provide full blinding. These are first-person comparisons under the conditions you report. Nothing here measures spinal frequencies or autonomic states. Saving an observation is optional. The record stays in this browser unless you include it in an exported backup. The mathematical CSVs exclude reports and notes.

## Readings and preserved editions

The [Māṇḍūkya Upaniṣad, verse 8](https://www.franpritchett.com/00indciv/04upan/txt_mandukya_upan.html) discusses Om in terms of A, U and M. The geometry comes from a personal observation. Studio uses that three-part reading for `ॐ`, `Aum`, `Om` and `Ohm`. Enter `ओम्` or `/om/` to compare O followed by M, and `oṃ` for the nasal mark.

[Previous outline release](https://6d351b6f-lissajous-mantras.kilani-ramsey.workers.dev/) · [Previous Spectrum](https://www.ramseykilani.ca/mantras/?map=spectrum) · [Earlier Studio](https://www.ramseykilani.ca/mantras/?map=legacy) · [Classic](https://www.ramseykilani.ca/mantras/classic/)

The calculation runs through [the sweep](src/math/sweep.ts), [ellipse geometry](src/math/ellipse.ts) and [Fourier transform](src/math/fourier.ts). See [the ordered search](src/studio/axis-fit.ts), [report format and scoring](src/studio/observations.ts) and [acceptance checks](PROJECT_INTENT.md#checks-that-carry-the-intent-into-code) for how to test both directions.
