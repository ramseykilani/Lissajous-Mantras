# The continuous movement behind A–U–M

[Watch without letters](https://www.ramseykilani.ca/mantras/?view=sweep) · [Live Frequency view](https://www.ramseykilani.ca/mantras/?lens=fourier) · [Explore Fourier reconstruction](https://www.ramseykilani.ca/mantras/?view=fourier) · [Change the body range](https://www.ramseykilani.ca/mantras/?view=hypothesis)

## What this project is for

The starting point is a first-person interoceptive experience of Om during meditation—one that can happen silently in the mind or aloud—which yielded a new map of Om: a tall narrow oval opening through a circle into a wide narrow oval and vanishing. Because the universe is non-dual, this instrument serves as an external tool focused specifically on **Mantra ↔ Math ↔ Feel in the body** in two ways:

1. **Practice aid.** If the mathematical map is accurate, seeing what the math looks like helps guide and deepen interoceptive practice. (Traditional mantra practice also uses other parallel maps—such as English meaning or deity imagery—that sit outside this tool.)
2. **Hypothesis explorer across all sounds.** Expanding the Om map into multiple synchronized mathematical forms (the oval-to-circle-to-oval, a line moving up and down the body, live rotating complex phase and Fourier frequency views) and extending it to **all other sounds** lets practitioners take those predictions into their body to see whether what the map shows matches what they actually feel.

Read the [owner’s account and decisions](PROJECT_INTENT.md) for the intended experience. The formulas here are a versioned proposal. Think of the letters as **pearls on a string**: A, U and M help you find your way along the string, while the movement exists between them and continues with all letters removed. Every aspect—sound, script, bodily feel, voice, graph, animation, and mathematical frequency—is a map pointing toward the same ineffable thing. The mathematical/frequency map is our attempt at the most objective, reproducible map we can currently make.

- **Forward question.** Taking rising A–U–M as our settled basis, does this mathematical rule accurately predict how other sounds and mantras feel in the body?
- **Inverse question.** If you start with a felt movement in the body, can the same rule suggest chantable vowels, syllables or hums that bring you back there?
- **Practice check.** Does the map match what is actually felt during mental or voiced interoceptive practice—and if it disagrees, how should we revise the equations?

![A continuous sequence of filled ellipses. Area rises and falls while the shape coordinate falls and the proposed body height rises.](examples/aum-geometry.svg)

## The observation to preserve

Something appears very tall and narrow, opens through a circle, becomes very wide and thin and disappears. **The filled area represents the feeling.** At either limit there is no area. Both limits are the same silence. A vertical line and a horizontal line describe two ways of approaching that silence. Neither remains on the screen.

Each pass is continuous, including at the letters. Both limits have zero area. After a complete pass the player leaves a second of silence by default, adjustable in **Sound settings**. Setting it to zero joins adjacent passes immediately. The gap lies outside the normalized time and Fourier transform window. A selected syllable has the same rule when repeated alone.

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

The live **Frequency** lens renders the filled oval, the rotating tip-to-tail complex Fourier epicycles, and the harmonic amplitude bars simultaneously in real time alongside the rising body line. The [Fourier panel](https://www.ramseykilani.ca/mantras/?view=fourier) lets you drop components, remove phase, inspect the inverse shape and export all 256 coefficients. Both sample `z(j/N)` for `N = 256` and `j = 0 … N−1`, counting the closing instant once.

```text
C[k] = (1/N) Σⱼ z[j] exp(−2πijk/N)
z[j] =       Σₖ C[k] exp(+2πijk/N)
```

The two full-sweep frequencies are 0 and 1 **turns per pass**, or bins 0 and 1/256 **cycles per sample**. Bins above half the sampling rate encode negative turns. A full inverse recovers the sampled values up to floating-point error. It makes no claim about detail between samples in an arbitrary phrase. The screen lists components above 10⁻¹² in amplitude. The CSV includes all coefficients. The error is the root mean square distance between the complex samples and their reconstructions.

Inspect the shape recovered from the inverse. For a partial path with radius multiplier `ρ`, area is `ρ² sin(πs)`. Recover `ρ` by taking the square root of that ratio. A partial reconstruction can exceed the allowed range or fall outside the modeled half-plane. The inspector labels that case instead of fabricating a shape.

### The carrier spectrum in Studio

While the trajectory Fourier transform of `z(t)` decomposes rhythmic **turns per pass** (0 and +1 for standalone AUM), Studio also displays a **stationary-phase carrier-wave Fourier spectrum** right beside the seated body on the primary screen (`src/math/fourier.ts`, `carrierFourier`).

```text
f(h)   = f₀ + h·(f₁ − f₀)                   (f₀ = 32, f₁ = 288 cycles/pass, N = 1024)
Φ(t)   = 2π ∫₀ᵗ f(h(τ)) dτ
ψ(t)   = √area(t) · exp(i Φ(t))
P(h)   = |FFT(ψ)[f₀ + 256·h]|²
```

Each frequency bin `k = 32 + 256h` is labelled with the height used in the encoding. Stationary phase gives a useful approximation to spectral density in the interior of a smooth, increasing sweep. Near endpoints, for repeated visits and where the derivative vanishes, the finite transform can show extra peaks or interference. Regional power here means a sum of squared Fourier magnitudes divided by the sum in the displayed band.

On a full-radius sweep the normalized horizontal share `h = rₓ²/(rₓ²+rᵧ²) = cos²(πs/2)` is the proposed body position.
- For standalone `AUM`, `s(t) = 1 − t` and `h(t) = (1 − cos(πt))/2`. Angular speed is constant. The height changes fastest through U at half time, and more slowly near A and M at approximately .101 and .899 of the pass.
- The ratio `area / (dh/dt) = 2/π` is constant throughout the interior. Integrated **area per unit height** is exactly uniform. The actual finite **carrier spectrum** has equal leading peaks near 2.73% and 97.27% for full Om. It is also distinct from the exact two-component trajectory above. Compare the two [numerical observables](research/physics/DIRECT.md).

### Can two observations stand for OM?

Try [O and M only](https://www.ramseykilani.ca/mantras/?labels=om&view=fourier). The shorter reading has a linguistic motivation. [Sanskrit vowel combination](https://learnsanskrit.org/guide/core/vowel-combinations/) can merge a and u into o. The [Māṇḍūkya Upaniṣad, 8–12](https://www.franpritchett.com/00indciv/04upan/txt_mandukya_upan.html) reads Om through A, U and M and associates them with waking, dreaming and deep sleep. Neither source specifies the geometry.

OM gives two landmarks on the same sweep. Both Fourier terms are present at **both** marks and everywhere between. Suppose we already know the allowed frequencies are zero and one turn per pass. At the O marker take the complex shape `zO` at `tO = 0.25`. At M take `zM` at `tM = 0.975`. Both times follow from the articulation rule below. Solve the two equations for the two unknown complex coefficients.

```text
q(t) = exp(2πit)
C₁ = (zM − zO) / (q(tM) − q(tO))
C₀ = zO − C₁ q(tO)
z(t) = C₀ + C₁ q(t)
```

The result is exactly `C₀ = ½` and `C₁ = −½`. Any two distinct phases of this model suffice. Taking the two silent limits would fail because their phases in q coincide. Letters alone, two unlabelled heights, or two area values alone do not supply these data. The 256-sample transform independently checks which frequencies occur. The two-point fit is also checked between samples. Applying the same two-term assumption to the explicit phonetic sequence [om] fails. Its partial sweep starts near O.

Standalone `ॐ`, `Om`, `Oṃ`, `ओं` and `ओम्` all select the same A–U–M sweep in this edition. Choose the explicit phonetic input `/om/` to compare a sequence through `o` at 25% and `m` at 97.5%. See the [alias checks](src/studio/centers.test.ts). In the named Sanskrit readings the opening A, U and M landmarks are part of a continuous phrase with its own pacing. See [recitation checks](src/studio/recitations.test.ts).

### The six-syllable test

[Lotsawa House](https://www.lotsawahouse.org/tibetan-masters/mipham/six-syllable-avalokiteshvara) and [Khyentse Vision Project](https://www.khyentsevision.org/static/published-pdfs/D391_Six-Syllable_Mantra_Supplication_Sadhana.pdf#page=8) print the Sanskrit form and a Tibetan practice reading together. [Sanskrit phonetics](https://prakrit.info/vrddhi/grammar/chapter-1/) distinguishes the long rounded o [oː], the short a [ɐ] and the long ā [aː]. A nasal finish may affect the preceding vowel. Our bracketed cues describe one broad reading. Individual speakers and lineages vary.

| Reading | Six syllables | Syllable nucleus heights on the full scale |
| --- | --- | --- |
| [Sanskrit](https://www.ramseykilani.ca/mantras/?view=mani) | oṃ · ma · ṇi · pad · me · hūṃ | 50% (a→u→m), 2.5%, 12.5%, 2.5%, 6.25%, 50% |
| [Tibetan practice](https://www.ramseykilani.ca/mantras/?view=mani&reading=tibetan) | om · ma · ni · pe · mé · hung | 25%, 2.5%, 12.5%, 6.25%, 6.25%, 50% |

The sources document readings. The heights come from this edition’s [place and nasality rule](src/math/ellipse.ts). Tibetan `om` starts its marked sequence at `o`. The Sanskrit and Tibetan endings also differ. The Tibetan practice proxy ends on velar `ṅ` at 50% and the Sanskrit reading on a labial hum at 97.5%.

## How other sounds enter the experiment

**Place and nasality model.** Studio gives the [Sanskrit inventory](src/phonetics/registry.ts) numeric place values L. These run from 0 for the throat through ¼ for the palate, ½ for retroflex, ¾ for dental and 1 for labial. Mixed places use intermediate values. The phonetic categories motivate the inputs. Their spacing, the choice of equal coefficients, the lip term and the 2.5% inset are modeling decisions. They are not physical laws attributed to Pāṇini. No chakra coordinate enters the following forward equation.

```text
h = clamp((L + nasal) / 2 − (R − R₀) / 8, 0.025, 0.975)
s = (2 / π) · arccos(√h)
```

- The lip-rounding term `−(R − R₀) / 8` is identically `0` for all Sanskrit reference sounds (`R = R₀`) and activates only when an explicit IPA reading varies lip rounding (e.g., Japanese compressed `[mɯᵝ]` = `56.25%` and unrounded `[mɯ]` = `62.5%` vs. rounded Sanskrit `[mu]` = `50%`).

| Sound | Model inputs `(L, nasal)` | Derived `h` | Shape `s = (2/π) arccos(√h)` |
| --- | --- | ---: | ---: |
| A (`a/ā`), K/G | `(0, 0)` | 2.5% | 0.899 |
| E (`e`), AI (`ai`) | `(⅛, 0)` | 6.25% | 0.839 |
| I (`i/ī`), C/J, Y, Ś | `(¼, 0)` | 12.5% | 0.770 |
| O (`o/au`), Ṛ, Ṭ/Ḍ, R, Ṣ | `(½, 0)` | 25.0% | 0.667 |
| Ḷ, T/D, L, S | `(¾, 0)` | 37.5% | 0.580 |
| U (`u/ū`), P/B, V | `(1, 0)` | 50.0% | 0.500 |
| Ṅ, Ñ, Ṇ, N | `(0..¾, 1)` | 50% · 62.5% · 75% · 87.5% | 0.500 → 0.230 |
| M / ṃ | `(1, 1)` | 97.5% | 0.101 |

**Open empirical question.** The rule places palatal `i` at 12.5% and `e` at 6.25%, below `u` at 50%. Repeated independent reports of a higher `i` than `u` would challenge this ordering. A microphone reading of a vowel formant cannot settle the location of the sensation.

A naming detail matters when reading the code. In the Studio implementation, `target.s` is Sanskrit *sthāna* **L**, `orthogonalHeight(target)` computes `h`, `verticality(target)` returns `s = (2/π) arccos(√h)`, and `bodyAt(s, axis)` maps `s` back to `h = cos²(πs/2)`.

### Sanskrit *prayatna* radius modulation

Studio assigns openness `p` and a nasal indicator for the selected reference reading. These numbers are model parameters.

```text
ρ = 1                  if p ≥ 0.99 (vivṛta vowel) or nasal = 1 (anunāsika)
ρ = (1 + 2·p) / 3      otherwise (stops ⅓, semivowels 0.53, fricatives 0.73)
```

Open vowels and sustained nasals keep full radius `ρ = 1` (leaving standalone AUM completely unchanged), while oral consonants constrict linearly in proportion to oral closure without dropping to zero mid-word.

### Smooth wave motion & natural phonetic pacing (exact constant speed for standalone AUM)

Standalone **AUM** (`ॐ`, `AUM`, `Om`, `Ohm`, `a u m`) and its exact time-reverse (`m u a`) retain exact constant angular speed (`s = 1 − t`, `area = sin(πt)`, exact two-term Fourier `½ − ½ e^{2πit}`).

All other unpinned phrases flow continuously as one unbroken wave with no gaps between words:

- **Turns and glides.** Between knots with zero slopes, use `sₐ + (sᵦ − sₐ)(1 − cos(πu))/2`. Through monotone runs, Fritsch–Butland cubic Hermite tangents let intermediate landmarks pass without pauses or overshoot. Smoothing the motion can still leave substantial higher Fourier components.
- **Phonetic beat pacing:** Sustained vowels and closing hums carry the rhythm while quick stops pass briskly:
  - Long vowels (`ā, ī, ū, ṝ, ḹ, e, o, ai, au`): weight `2.0`
  - Closing nasal hums (`m, ṃ, ṅ, n, ñ, ṇ` in coda): weight `1.5`
  - Short vowels (`a, i, u, ṛ, ḷ, ê, ô`): weight `1.15`
  - Onset nasals: `0.55` (`0.65` in short 2-phone words like `mu`)
  - Approximants / fricatives / final breath: `0.45–0.55`
  - Stops (`p, b, t, d, k, g, c, j`): `0.25` plain / `0.35` aspirated
  - Silent fade boundaries: `0.45`

**A moving nucleus.** [Sanskrit ai and au](https://prakrit.info/vrddhi/grammar/chapter-1/) are modeled as single syllable nuclei. The `ai` path goes from open `a` (2.5%) through the label at 6.25% and toward `i` at 12.5%. The `au` path passes 25% toward `u` at 50%. A final labial hum can then take either to 97.5%. The shape and the pacing still differ from standalone AUM.

A partial sweep extends its end directions by up to `margin = 2 asin(√.025)/π` in angular coordinate s. This corresponds to 2.5% of height only at a pole. At an interior end the radius goes to zero smoothly over the extension. A stationary vowel opens and closes in place with `ρ = sin(πt)`. Explicit times in a body draft override phonetic pacing.

## Mapping to the body and back

Let `V` and `H` be the proposed heights approached near s = 1 and s = 0. Body heights run from 0 at the base to 1 at the crown.

```text
height = H + sin²(πs/2)(V − H)
s      = (2/π) asin(√((height − H) / (V − H)))
```

The body limits can describe a subinterval. Changing those limits leaves the shape and its trajectory coefficients intact. It changes the encoded height and can therefore change the carrier spectrum. The inverse above assumes a height within distinct limits.

Studio uses the [full upward scale](https://www.ramseykilani.ca/mantras/?range=full) by default. The direction is settled. The true extent is an open question. With `V=0` and `H=1`, standalone AUM gives `height(t) = (1 − cos(πt))/2`. A, U and M occur at 2.5%, 50% and 97.5% of **height**. The O mark is at 25%. Both limits have zero visible area. A shorter phrase uses its own landmarks on the same scale.

Rising Om aligns with both ancient textual accounts and the owner’s interoceptive experience. In [this translation of the Bhāgavata Purāṇa, 11.14.34](https://vedabase.io/en/library/sb/11/14/34/), the breath ascends to the heart and Om continues upward. A [modern nāda exercise](https://www.devvratyoga.com/learning-resources/nadanusandhana/) and [Ramakrishna Math guidance](https://www.rkml.org/downloads/wm24may13.pdf#page=1) likewise direct attention from the lower body through the middle toward the head. We take rising Om as the basis for exploring other sounds.

The earlier [belly-to-head span](https://www.ramseykilani.ca/mantras/?range=chant) maps every s into 16–92%. It remains available explicitly. **Range** preserves the rising orientation and keeps the two limits at least five percentage points apart. Opening a descending design for editing keeps its extent and restores the upward basis.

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

Studio uses the same height `h = H + sin²(πs/2)(V − H)` for the rising plot, the body marker and the watercolor. This display convention assigns equal changes of optical frequency to equal changes in height. No center name or guide enters the calculation. The [limits of visibility vary](https://cie.co.at/eilvterm/17-21-003). We use the [380–780 nm interval](https://cie.co.at/publications/cie-disk-d002-rel-13) and the [vacuum speed of light](https://physics.nist.gov/cuu/Constants/Value/c.html).

```text
c       = 299792.458 nm · THz
f(h)    = c / 780 + h (c / 380 − c / 780)     in THz
λ(h)    = c / f(h)                             in nm
```

The frequency midpoint is 586.6 THz, or 511.0 nm. A scale linear in wavelength would give 580 nm there. Two low centers can both appear red and two high centers violet. The [earlier Spectrum model](SPECTRUM.md) keeps its own linear wavelength scale.

[Optics](src/math/optics.ts) interpolates the [CIE 1931 2° color matching functions](https://www.cie.co.at/datatable/cie-1931-colour-matching-functions-2-degree-observer) at this wavelength. [Studio](src/studio/light.ts) uses the resulting hue in Oklab with [CSS Color 4 conversions](https://www.w3.org/TR/css-color-4/#color-conversion-code). The renderer adjusts lightness and limits chroma to fit sRGB while keeping the paper grain legible. The THz and nm readouts describe the ideal spectral sample. Display pixels approximate its appearance. Voice pitch, Fourier frequency and a person's report remain independent.

**Check the assignment.** In the full sweep U is a circle at 0.500. Heart is nearby at 0.540, or 602.8 THz. Switch to the dantian guide or remove all names. The circle must keep the 0.500 color. Now try the 16–92% range. U is still a circle but moves to 0.540 and takes the previous Heart color. Returning to any given height in reverse must reproduce its color. Both zero-area limits remain empty. The independent ruler can sample them. To check whether the colors influence a reported path, compare fresh reports from silent passes with the height colors, fixed vermilion and all visual hints hidden.

### Does Mu go the other way?

[Compare Mu](https://www.ramseykilani.ca/mantras/?view=mu) with AUM and its exact time reverse. For [Zen Mu](https://www.mountaincloud.org/shukman-case-1-gateless-gate-joshus-dog-mu/), the nearest short Sanskrit form is मु. [Japanese vowel descriptions](https://ielp.ehe.osu.edu/files/2025/09/IPA_Japanese.pdf#page=3) allow lip compression or an unrounded realization. [Sanskrit u](https://vishvasa.github.io/sanskrit/vyAkaraNam/whitney/06_Chapter_II_PRONUNCIATION/) is rounded. We retain the same base gesture and vary only R. The numerical lip weight predicts the following positions. Testing this sign and size requires evidence independent of the choice of coefficient.

| Selected reading | R | s at the vowel | Full-axis height | Fraction of AUM retraced |
| --- | ---: | ---: | ---: | ---: |
| Japanese 無 [mɯᵝ], compressed | 0.5 | 0.4601 | 56.25% | 43.42% |
| Japanese [mɯ], unrounded | 0 | 0.4196 | 62.5% | 36.84% |
| Sanskrit मु [mu], rounded | 1 | 0.5 | 50% | 50% |

The denominator is the marked AUM height span, 0.975 − 0.025. Divide the distance in h from m to the vowel by that span. The percentages exclude the two fades. None reaches the O mark at 25% or A at 2.5%.

See the [complete pronunciation audit](PRONUNCIATION.md) for the selected readings, approximation limits and sources.

### From the body back to words

The inverse recovers a continuous coordinate within the chosen limits. Finding words is a second, approximate step. Current Studio searches a **chantable pool** of open vowels, lip-refined vowels, syllables (`CV` and `CVṃ`, including chakra bījas and classic seeds), and sustained nasal hums (`m, ṃ, ṅ, n, ñ, ṇ`) spanning `2.5%–97.5%` with zero unpronounceable bare stops. The editor chooses the nearest height with feeling (**Tight** → open/clear, **Heavy** → airy/aspirated, **Buzzing** → humming/nasal) and simplicity as tie-breakers. **Fit one seed** searches allowed ordered sequences for two or three targets, minimizing squared height error weighted by squared intensity. Several can tie. This search and the inverse Fourier transform answer different questions.

The body bars accumulate the filled area over time in 256 spatial samples. Grouping into 3 or 7 bands leaves the path unchanged. The ink follows the exact predicted height between samples. The guide uses a separate voice model. Its power follows the area at constant articulatory strength. Optional pitch glide rises with `1 − s` and stays independent of the body range. The pitch, color and body assignments are projections and do not measure an internal physical signal.

### Offline bīja experiment after release 5658ead

Run `npm test -- tests/bija.test.ts` from the research checkout. Studio still uses the linear place/nasality rule. The 16–68% onset prediction belongs to the older calibrated table. The current five whole-pass dominant peaks cluster near the base. Those peaks are different quantities from the onset heights.

**Candidate.** Restrict this trial to three simple gestures with at most one oral constriction, at the start. Use the existing reading and times. For an oral consonant (openness below 1, nasal flag off) let L be inventory place. For labiodentals [ʋ v f] use the midpoint of dental and labial because both participate. Test distance from dental contact on the existing audible span, h = ε + (1 − 2ε)|L − L_dental|, ε = 0.025. Convert h back to shape with Studio’s inverse. Leave open vowels and nasals alone. This is a hypothesis about an ordinal coordinate, not a physical length. Dental as origin, equal place spacing, the midpoint and the span mapping are modeling choices made with the desired order known.

**Motion.** Reuse the existing path including radius. On the first interval replace local time u with 1 − (1 − u)³. On the second use u³. Apply only around an initial oral constriction. This gives zero first and second clock derivatives at contact without inserting a hold. After the vowel the clock is unchanged. Test the quadratic alternative too. Standalone Om has no oral constriction under this definition. Its original path, times and spectrum survive without an extra name check. No carrier weights change. The guide enters only after picking the global peak.

| Strongest peak (% of height) | Laṃ | Vaṃ | Raṃ | Yaṃ | Haṃ |
|---|---:|---:|---:|---:|---:|
| Published | 3.91 | 3.91 | 3.91 | 3.52 | 2.34 |
| Dental distance only | 2.34 | 3.52 | 3.91 | 3.91 | 4.30 |
| Cubic timing only | 37.50 | 49.22 | 24.22 | 11.72 | 2.73 |
| Together, coarse place | 2.73 | 25.78 | 25.78 | 49.22 | 73.83 |
| Together, labiodental midpoint | 2.73 | 14.06 | 25.78 | 49.22 | 73.83 |

**Challenge it.** At 1,024 samples, cross carrier spans 128, 256, 384 with independent 0.9×, 1× and 1.1× scalings of the first two landmark times. All five nearest regions agree in 27/27 combinations for cubic and 20/27 for quadratic. These are sensitivity checks on known cases. Raṃ lies only 0.78 percentage points above the 25% boundary by default. Distinct heights do not imply distinct experiences. Laṃ and its vowel share height while radius changes. Check whether the slower consonant and quicker release feel plausible, especially for a brief r. Try unfamiliar controls before looking at predictions. The same cubic rule groups taṃ, daṃ and saṃ near 2.73%, śaṃ near 49.22%, and paṃ and kaṃ near 99.22% because the final hum dominates. Compare a labial glide with lip-to-teeth [ʋ]. If these groupings or timing fail, revisit the rule before extending it to connected speech. No evidence here establishes physiological resonance.


**Illustration sensitivity check.** Transfer the five colored vowel classes in the supplied Sanskrit Academy diagram to the inventory places as a proxy. Approximate dot centers are in the offline test. Keep timing, dental reference, labiodental midpoint and carrier fixed. Normalized cumulative distances between successive centers give places 0, .256, .550, .8595, 1. Peaks become 2.73%, 8.98%, 31.25%, 59.38%, 83.98% in table order. Horizontal position gives 2.73%, 6.64%, 39.45%, 73.05%, 87.89%. Om stays identical. The five-way match depends on the spatial scale. These illustration coordinates are uncalibrated. A stronger test would derive locations and timing from independent recordings of the chosen reading before looking at the body guide.

### Seven-position investigation • supersedes the five-peak trial

[Owner’s clarification](PROJECT_INTENT.md) and [full analysis](research/README.md). The live edition stays on the released equations. The cubic clock was selected with the expected answers known. It predicts a much later release than independent [tongue recordings](https://doi.org/10.5281/zenodo.2273898) and does not confine the full sound to a small range. Do not use its five matching peaks as validation.

The hypothesis has three parts. Om rises with endpoints still to be determined. The other seeds may trace shorter local sweeps. All seven regions, including Brow and Crown, matter. Different [readings of the upper pair](research/UPPER-SOURCES.md) imply different observations. An empty signal has no peak. A shared Om cannot acquire two distinct unique peaks just from a change of label.

**Baseline constraint.** For measured time fraction `t` write `H(t) = (1 − cos πt)/2`. Current Om has height `h = H(t)` and unit-normalized filled area `A = sin πt`. A monotone rescaling `h = a + (b − a) H(t)` preserves that area. The actual short syllables in Studio all share the same modeled vowel near .025 and hum near .975. Consequently they already traverse at least .95 before considering the outer limits. A smoother onset or a lower peak leaves that obstruction in place. Even allowing arbitrary earlier complex samples with the same energy, keeping the present path from the vowel onward excludes a majority of power in the assigned region in all [prefix checks](research/physics/PREFIX.md).

**Exploratory syllable hypothesis.** Treat the initial oral constriction as establishing a reference frame that lasts for the entire syllable. Put the labiodental halfway between dental and labial and use distance from the dental point on the five equally spaced place classes. Bisect neighboring distinct distances for the *complete* inventory, extend the outside edges by half a gap, clip, then apply the ordinary .025 margins. Within the interval [L,R] let `h = L + (R−L) H(t)`, `r = sin πt`, `A = 2r²√(h(1−h))`. The inverse aspect, area and Fourier transform retain their usual meanings. Om still follows the baseline. This question applies to a single oral onset, simple vowel and nasal ending. Treat a cluster or a vowel on its own as outside this model. No seed name or body marker enters that calculation.

This hypothesis gives five local concentrations with area-derived spectra. It identifies Yaṃ with Śaṃ and Raṃ with Ṣaṃ. The same place cannot resolve those Brow alternatives. A decaying influence inferred from [PB2007](https://doi.org/10.5281/zenodo.6390598) fails to maintain localization. The dental choice and persistence require independent justification. Test for different outcomes on place-matched consonants, and measure whether their differences persist into the vowel and hum. See the [continuous errors](research/physics/GRADED.md), [specificity check](research/physics/SPECIFICITY.md) and [control subtraction](research/physics/CONTRAST.md).

**What the present signal rules out.** The [time-window analysis](research/physics/WINDOWS.md) excludes all shared nonnegative envelopes for the five current signals on the studied 1,024 samples. The [ending calculation](research/physics/SUFFIX.md) fixes the openings of the four semivowels and excludes a shared continuation even if we choose its entire waveform. Changing the relative positions of the sounds can evade these conditions. Neither calculation measures physiology.

**A conditional prediction for Om.** `dh/dt = (b−a)πA/2`. The area integrated across a height interval is proportional to its length. For three equal durations the final third begins at `a + .75(b−a)`. Its area-weighted center is `(a + 7b)/8`. At full range this is exactly .875, the existing Brow marker. For any limits that enter Root and Crown, the last third covers all of Brow, giving it a share `.60/(b−a)` of the final third’s area. Its Fourier share is a separate calculation. Change the duration of the hum to five of eleven seconds or use seven equal bands to challenge the interpretation. Whole-Om power and the final part give very different answers. See the [direct comparison](research/physics/DIRECT.md).

The [research lab](research/lab/index.html) is a separate, silent experiment. Its timing masks retain original oscillator phase and never change the primary chart. The prerelease tests in `tests/seven-sweeps.test.ts` verify the original Om at every carrier sample, exact guide independence, alternate endpoints, ties and silent limits. No new mapping is selected for Studio on the basis of target agreement.

## How to test the map in practice

The primary test is direct interoceptive practice on sounds beyond A–U–M: look at what the mathematical map predicts for another sound, take that sound into silent or voiced practice, and notice whether what arises in the body matches the map.

| Trial | Prediction under the current rule | What would call the rule into question |
| --- | --- | --- |
| AUM with three, two or no labels | The encoded path and 2-term Fourier spectrum (`½ − ½ e^{2πit}`) are identical. | A change in the rendered path points to an implementation error. A change in felt movement with the same path suggests the labels themselves matter to the person. |
| Front and back vowels | The current marks for `a, e, i, o, u` are 2.5%, 6.25%, 12.5%, 25% and 50%. | Consistent independent reports of `i` above `u` challenge this order. |
| Laṃ, Vaṃ, Raṃ, Yaṃ and Haṃ | Studio's initial marks are 37.5%, 50%, 25%, 12.5% and 2.5%. Each passes through 2.5% for the vowel and 97.5% for the hum. | Compact, separate whole-syllable paths would challenge the shared landmarks. Compare the seven-position alternative above, including Brow and Crown. |
| Mu with compressed, unrounded, and rounded lips | Unrounding raises height: `[mu]` reaches 50% (circle), `[mɯᵝ]` reaches 56.25%, and `[mɯ]` reaches 62.5%. | Feeling unrounded `[mɯ]` drop *lower* than rounded `[mu]` would invert the lip-rounding sign; feeling no difference would challenge adding the lip term. |
| *Oṃ maṇi padme hūṃ* in two readings | The current `i` and `e` nuclei reach 12.5% and 6.25%. The Sanskrit `pad` nucleus is at 2.5% and Tibetan `pe` at 6.25%. The final nasal places also differ. | Consistently experiencing these nuclei or endings in the opposite order would challenge the assumed place scale. |
| Body → Mantra suggestions | Chantable syllables and hums cover 0–100% cleanly without bare stops. | Practicing a suggested syllable and reliably feeling it in a different region points to where the sound table needs revision. |

1. **Explore a sound beyond A–U–M.** Enter a mantra or sound, inspect its filled oval, rising/falling body line, and live **Frequency** view together.
2. **Practice it in the body.** Step away from the screen or sit with the map—silently in the mind or aloud—and notice whether the felt movement matches what the map predicts.
3. **Share what happened directly.** Practitioners do **not** report phenomena inside the tool. Talk directly with the project owner about what matched, what felt different, or what the actual map looks like for that sound, so the equations and code can be refined explicitly.

## Readings and preserved editions

The [Māṇḍūkya Upaniṣad, verse 8](https://www.franpritchett.com/00indciv/04upan/txt_mandukya_upan.html) discusses Om in terms of A, U and M. The geometry comes from a personal observation. Studio uses that three-part reading for `ॐ`, `Aum`, `Om` and `Ohm`. Enter `/om/` for the distinct two-phoneme comparison.

[Previous outline release](https://6d351b6f-lissajous-mantras.kilani-ramsey.workers.dev/) · [Previous Spectrum](https://www.ramseykilani.ca/mantras/?map=spectrum) · [Earlier Studio](https://www.ramseykilani.ca/mantras/?map=legacy) · [Classic archive](https://github.com/ramseykilani/Lissajous-Mantras/tree/dd8e1b202f22bab25909a46a131b6325ca12769b/classic)

The calculation runs through [the sweep](src/math/sweep.ts), [ellipse geometry](src/math/ellipse.ts) and [Fourier transform](src/math/fourier.ts). See [the ordered search](src/studio/axis-fit.ts) and [acceptance checks](PROJECT_INTENT.md#checks-that-carry-the-intent-into-code) for how to test both directions.
