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

### Stationary-phase carrier-wave Fourier (primary chakras on the main screen)

While the trajectory Fourier transform of `z(t)` decomposes rhythmic **turns per pass** (0 and +1 for standalone AUM), Studio also displays a **stationary-phase carrier-wave Fourier spectrum** right beside the seated body on the primary screen (`src/math/fourier.ts`, `carrierFourier`).

```text
f(h)   = f₀ + h·(f₁ − f₀)                   (f₀ = 32, f₁ = 288 cycles/pass, N = 1024)
Φ(t)   = 2π ∫₀ᵗ f(h(τ)) dτ
ψ(t)   = √area(t) · exp(i Φ(t))
P(h)   = |FFT(ψ)[f₀ + 256·h]|²
```

Because each frequency bin `k = f₀ + 256·h` maps linearly to body height `h ∈ [0, 1]`, the FFT of `ψ(t)` acts as a direct **height-frequency analyzer**: by the stationary-phase principle, energy concentrates wherever the wave dwells or turns around smoothly (`dh/dt = 0`).

With body height defined as the Lissajous oscillator’s **horizontal energy share** `h = rₓ² = cos²(πs/2) = (1 + cos(πs))/2`:
- For standalone `AUM` (`s(t) = 1 − t`), `h(t) = (1 − cos(πt))/2` is a quarter-wavelength-shifted half-sine, spending more time near `A` (`t ≈ 0.101`) and `M` (`t ≈ 0.899`) and moving fastest through `U` (`t = 0.5`).
- Its velocity `dh/dt = (π/2) sin(πt)` cancels the ellipse area `sin(πt)` identically: `P(h) ∝ area / |dh/dt| = 2/π = constant`—so standalone **Om produces an even, flat white spectrum across every chakra from Root to Crown**, while multi-syllable mantras and bījas carve out sharp, distinct spectral peaks at the specific heights where they dwell.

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

**OM** uses the same `A–U–M` sweep (`2.5% → 50% → 97.5%`) wherever Sanskrit `Om` (`ॐ` / `oṃ`) appears—both standalone and opening longer Sanskrit mantras (*oṃ namaḥ śivāya*, *oṃ maṇi padme hūṃ*, *oṃ gaṃ gaṇapataye namaḥ*, *oṃ namo bhagavate vāsudevāya*), flowing continuously into the next syllable with no gap between words. The literal spellings **ओम्**, **ओं** or **/om/** remain available to compare a trajectory starting near `o` (`25%`). [Sound readings](SOUNDS.md) lists the landmarks.

### The six-syllable test

[Lotsawa House](https://www.lotsawahouse.org/tibetan-masters/mipham/six-syllable-avalokiteshvara) and [Khyentse Vision Project](https://www.khyentsevision.org/static/published-pdfs/D391_Six-Syllable_Mantra_Supplication_Sadhana.pdf#page=8) print the Sanskrit form and a Tibetan practice reading together. [Sanskrit phonetics](https://prakrit.info/vrddhi/grammar/chapter-1/) distinguishes the long rounded o [oː], the short a [ɐ] and the long ā [aː]. A nasal finish may affect the preceding vowel. Our bracketed cues describe one broad reading. Individual speakers and lineages vary.

| Reading | Six syllables | Syllable nucleus heights on the full scale |
| --- | --- | --- |
| [Sanskrit](https://www.ramseykilani.ca/mantras/?view=mani) | oṃ · ma · ṇi · pad · me · hūṃ | 50% (a→u→m), 2.5%, 85%, 2.5%, 70%, 50% |
| [Tibetan practice](https://www.ramseykilani.ca/mantras/?view=mani&reading=tibetan) | om · ma · ni · pe · mé · hung | 25%, 2.5%, 85%, 70%, 70%, 50% |

The source establishes the readings. **The percentages are predictions of our rule.** Notice how Sanskrit `oṃ` opens through the exact same `a → u → m` sweep as standalone `Om` (compressed into the opening of the continuous wave), while Tibetan *om* starts on rounded `o` (25%). The front vowels `i` (85%, brow) and `e` (70%, throat) rise high in the upper body; in Sanskrit, *ma* and *pad* drop back to short open `a` (2.5%) before rising to `e` (70%) in *me*, while Tibetan *pe* lifts directly to `e` (70%) and carries into *mé* (70%), finishing on velar `ṅ` (94%) instead of labial `m` (97.5%).

## How other sounds enter the experiment

**Guiding principle — Sanskrit’s own orthogonal math (zero per-letter hardcoding).** Rather than using a hand-authored lookup table per phoneme, Studio derives every sound’s rising body height `h ∈ [0.025, 0.975]` (shape coordinate `s = 1 − h`) from a single closed-form equation (`orthogonalHeight` in `src/math/ellipse.ts`) over the six orthogonal axes built into Pāṇini / *Śikṣā* phonology:

- `sthāna` (`L`: `0` *kaṇṭha*, `0.125` *kaṇṭha-tālu*, `0.25` *tālu*, `0.50` *mūrdha* / *kaṇṭha-oṣṭha*, `0.75` *danta*, `1.0` *oṣṭha*)
- `ābhyantara prayatna` (`p`: `1` *vivṛta* vowels, `0.6` *īṣat-vivṛta* fricatives/aspirate, `0.3` *īṣat-spṛṣṭa* semivowels, `0.05` *anunāsika*, `0` *spṛṣṭa* stops)
- `anunāsika` (`nasal ∈ {0, 1}` cranial/nasal resonance)
- `oṣṭhya-vṛtta` (`R ∈ [0, 1]` lip rounding)
- `ghoṣa` (voicing) and `prāṇa` (breath/aspiration)

```text
If nasal = 1 (anunāsika):
  h = clamp(0.88 + 0.095·L, 0.025, 0.975)

Otherwise (oral cavity resonance):
  cavity(L)    = 0.85·(L / 0.25)^0.28           for L ≤ 0.25  (kaṇṭha → tālu)
               = 0.375                          for kaṇṭha-oṣṭha rounded vowels (o, au)
               = 0.85 − 0.30·(L − 0.25)         for L > 0.25  (tālu → oṣṭha)
  closureScale = 1                              for vowels (p = 1)
               = 0.45 + 0.45·p                  for consonants (p < 1)
  breathLift   = 0.68·prāṇa·(1 if L=0 else 0.22) + 0.06·(1 − ghoṣa)   (for p < 1)
  h            = clamp(cavity·closureScale + breathLift − ⅛·R, 0.025, 0.975)
```

| Sound | Orthogonal features | Derived `h` | Shape `s` |
| --- | --- | ---: | ---: |
| A (`a/ā`) | `L=0, p=1, R=0` | 2.5% | 0.975 |
| O (`o/au`) | `L=0.5 (kaṇṭha-oṣṭha), p=1, R=1` | 25.0% | 0.750 |
| U (`u/ū`) | `L=1, p=1, R=1` | 50.0% | 0.500 |
| E (`e`) | `L=0.125 (kaṇṭha-tālu), p=1, R=0` | 70.0% | 0.300 |
| I (`i/ī`) | `L=0.25 (tālu), p=1, R=0` | 85.0% | 0.150 |
| M / ṃ | `L=1, nasal=1` | 97.5% | 0.025 |
| G (`ga`) | `L=0 (kaṇṭha), p=0, ghoṣa=1` | 2.5% | 0.975 |
| H (`ha`) | `L=0 (kaṇṭha), p=0.6, prāṇa=1` | 68.0% | 0.320 |

Notice what emerges **without hardcoding any mantra**: `a, o, u, e, i, m` hit their exact anchors; lip rounding (`−⅛·R`) gives rounded `[mu]` = `50%`, compressed `[mɯᵝ]` = `56.25%`, and unrounded `[mɯ]` = `62.5%`; velar `g` shares *kaṇṭha* (`2.5%`) with `a` so Gaṇapati’s `gaṃ` peaks at **Root**; `hūṃ` lights up **Heart + Throat**; and `aiṃ` peaks at **Throat**. Every coefficient in `orthogonalHeight` is an explicit hypothesis to test in direct interoceptive practice.

A naming detail matters when reading the code. In the Studio implementation, `target.s` is Sanskrit *sthāna* **L** (retained for Spectrum and Earlier Studio), `orthogonalHeight(target)` computes `h`, and `verticality(target)` returns `1 − h`.

### Sanskrit *prayatna* radius modulation

Locking radius to `ρ = 1` everywhere caused brief consonant stops (`p`, `t`, `d`, `k`) and transitions between closed nasals and open vowels to flash full-area circles when crossing 50%. Using Sanskrit’s own orthogonal openness (*ābhyantara prayatna* `p`), nasal resonance (*anunāsika*), and voicing (*ghoṣa*):

```text
ρ = 1                                         if p ≥ 0.99 (vivṛta vowel) or nasal = 1 (anunāsika)
ρ = clamp(0.35 + 0.55·p + 0.10·ghoṣa, 0.35, 1) otherwise
```

- Open vowels (`a, ā, i, u, e, o`) and sustained nasals (`m, ṃ, n, ṅ, ñ, ṇ`) keep full radius `ρ = 1` (leaving standalone AUM completely unchanged).
- Voiced breath `h` (`0.78`), sibilants `ś/ṣ/s` (`0.68`), semivowels `y/r/l/v` (`0.615`), voiced stops (`0.45`), and unvoiced stops (`0.35`) constrict smoothly in proportion to oral closure without dropping to zero mid-word.
- **How to challenge it:** If sustained stops or semivowels feel as full-bodied as open vowels, or if sustained low/high vowels (`ā`, `m`) need an area rule independent of `sin(πs)`, revise `prayatnaRadius` in `src/math/ellipse.ts`.

### Smooth wave motion & natural phonetic pacing (exact constant speed for standalone AUM)

Standalone **AUM** (`ॐ`, `AUM`, `Om`, `Ohm`, `a u m`) and its exact time-reverse (`m u a`) retain exact constant angular speed (`s = 1 − t`, `area = sin(πt)`, exact two-term Fourier `½ − ½ e^{2πit}`).

All other unpinned phrases flow continuously as one unbroken wave with no gaps between words:

- **Smooth shifted half-sine turns:** Between turning points (where direction reverses, so velocity passes smoothly through zero), `s(t)` follows a quarter-wavelength-shifted half-sine `s_a + (s_b − s_a)·(1 − cos(πu))/2`. Through multi-knot monotonic runs (such as `a → u → m` at the start of a mantra, or `a → ḥ → ś → i`), Fritsch–Butland monotone cubic Hermite tangents pass through every landmark smoothly without pausing, sharpening corners, or overshooting. Because the curve is $C^1$-smooth, high-frequency corner noise disappears from the Fourier spectrum.
- **Phonetic beat pacing:** Sustained vowels and closing hums carry the rhythm while quick stops pass briskly:
  - Long vowels (`ā, ī, ū, ṝ, ḹ, e, o, ai, au`): weight `2.0`
  - Closing nasal hums (`m, ṃ, ṅ, n, ñ, ṇ` in coda): weight `1.5`
  - Short vowels (`a, i, u, ṛ, ḷ, ê, ô`): weight `1.15`
  - Onset nasals: `0.55` (`0.65` in short 2-phone words like `mu`)
  - Approximants / fricatives / final breath: `0.45–0.55`
  - Stops (`p, b, t, d, k, g, c, j`): `0.25` plain / `0.35` aspirated
  - Silent fade boundaries: `0.45`

**A moving nucleus.** [Sanskrit ai and au](https://prakrit.info/vrddhi/grammar/chapter-1/) glide continuously inside one syllable from open `a` (2.5%) toward `i` (85%) or `u` (50%), passing the single labeled midpoint (`ai` 44%, `au` 25%) without adding an extra syllable. Because `aiṃ` rises through bright `i` (85%) under phonetic pacing, `aiṃ` and `aim` share the exact same `[m]` crown hum as `aum` while tracing a distinct vowel trajectory and harmonic spectrum.

To open and close a partial sweep, extend the initial and final directions by up to 0.025. At an interior end the radius goes to zero smoothly over the extension. A single fixed position opens and closes in place with `ρ = sin(πt)`. If a body draft supplies explicit times, those times take precedence.

## Mapping to the body and back

Let `V` and `H` be the proposed heights approached near s = 1 and s = 0. Body heights run from 0 at the base to 1 at the crown.

```text
height = H + s(V − H)
s      = (height − H) / (V − H)
```

The **shape** covers the entire interval by construction. The **body** can cover any chosen subinterval. Replacing height with its reflection leaves every shape, Fourier coefficient, and optional pitch glide unchanged.

Fresh work uses the whole [upward scale](https://www.ramseykilani.ca/mantras/?range=full) as the **settled basis** of the project. With `V = 0` and `H = 1`, height equals `1 − s`. For standalone AUM this gives `height(t) = t` throughout: A, U and M land at **2.5%, 50% and 97.5%**. The O mark is at 25%. The 0% and 100% limits are silent. A shorter phrase uses its actual landmarks on this same scale without any per-word rescaling.

Rising Om aligns with both ancient textual accounts and the owner’s interoceptive experience. In [this translation of the Bhāgavata Purāṇa, 11.14.34](https://vedabase.io/en/library/sb/11/14/34/), the breath ascends to the heart and Om continues upward. A [modern nāda exercise](https://www.devvratyoga.com/learning-resources/nadanusandhana/) and [Ramakrishna Math guidance](https://www.rkml.org/downloads/wm24may13.pdf#page=1) likewise direct attention from the lower body through the middle toward the head. Rather than debating contrary directions for Om, we take rising Om as the foundation and use it to extrapolate to all other sounds.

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

[Compare Mu](https://www.ramseykilani.ca/mantras/?view=mu) with AUM and its exact time reverse. For [Zen Mu](https://www.mountaincloud.org/shukman-case-1-gateless-gate-joshus-dog-mu/), the nearest short Sanskrit form is मु. [Japanese vowel descriptions](https://ielp.ehe.osu.edu/files/2025/09/IPA_Japanese.pdf#page=3) allow lip compression or an unrounded realization. [Sanskrit u](https://vishvasa.github.io/sanskrit/vyAkaraNam/whitney/06_Chapter_II_PRONUNCIATION/) is rounded. We retain the same base gesture and vary only R. Because rounding lengthens the vocal tract and lowers resonance while unrounding raises it, relaxing the lips keeps Mu higher above the circle (closer to `m`), whereas fully rounded Sanskrit `[mu]` reaches farthest back down to the 50% circle:

| Selected reading | R | s at the vowel | Full-axis height | Fraction of AUM retraced |
| --- | ---: | ---: | ---: | ---: |
| Japanese 無 [mɯᵝ], compressed | 0.5 | 0.4375 | 56.25% | 43.42% |
| Japanese [mɯ], unrounded | 0 | 0.375 | 62.5% | 36.84% |
| Sanskrit मु [mu], rounded | 1 | 0.5 | 50% | 50% |

The denominator is the marked AUM span, 0.975 − 0.025. Divide the distance from m to the vowel by that span. These fractions describe distance along s, excluding the two fades. None reaches O at 0.75 or A at 0.975.

See the [complete pronunciation audit](PRONUNCIATION.md) for the selected readings, approximation limits and sources.

### From the body back to words

The inverse recovers a continuous coordinate within the chosen limits. Finding words is a second, approximate step. Current Studio searches a **chantable pool** of open vowels, lip-refined vowels, syllables (`CV` and `CVṃ`, including chakra bījas and classic seeds), and sustained nasal hums (`m, ṃ, ṅ, n, ñ, ṇ`) spanning `2.5%–97.5%` with zero unpronounceable bare stops. The editor chooses the nearest height with feeling (**Tight** → open/clear, **Heavy** → airy/aspirated, **Buzzing** → humming/nasal) and simplicity as tie-breakers. **Fit one seed** searches allowed ordered sequences for two or three targets, minimizing squared height error weighted by squared intensity. Several can tie. This search and the inverse Fourier transform answer different questions.

The body bars accumulate the filled area over time in 256 spatial samples. Grouping into 3 or 7 bands leaves the path unchanged. The ink follows the exact predicted height between samples. The guide uses a separate voice model. Its power follows the area at constant articulatory strength. Optional pitch glide rises with `1 − s` and stays independent of the body range. The pitch, color and body assignments are projections and do not measure an internal physical signal.

## How to test the map in practice

The primary test is direct interoceptive practice on sounds beyond A–U–M: look at what the mathematical map predicts for another sound, take that sound into silent or voiced practice, and notice whether what arises in the body matches the map.

| Trial | Prediction under the current rule | What would call the rule into question |
| --- | --- | --- |
| AUM with three, two or no labels | The encoded path and 2-term Fourier spectrum (`½ − ½ e^{2πit}`) are identical. | A change in the rendered path points to an implementation error. A change in felt movement with the same path suggests the labels themselves matter to the person. |
| Front vs. back vowels (`a, o, u, e, i`) | Vowels ascend from Root to Brow (`a 2.5% → o 25% → u 50% → e 70% → i 85%`), with closed hums at the crown (`m/ṃ 97.5%`). | Consistently feeling `i` or `e` lower than `u`, or `o` higher than `u`, would call the acoustic vowel ordering into question. |
| Chakra bījas (`laṃ, vaṃ, raṃ, yaṃ, haṃ`) | Onsets step upward through the torso (`16% → 22% → 34% → 56% → 68%`), each opening into `a` and rising into the crown hum. | Feeling a different relative order across those five onsets would challenge the chakra-bīja alignment. |
| Mu with compressed, unrounded, and rounded lips | Unrounding raises height: `[mu]` reaches 50% (circle), `[mɯᵝ]` reaches 56.25%, and `[mɯ]` reaches 62.5%. | Feeling unrounded `[mɯ]` drop *lower* than rounded `[mu]` would invert the lip-rounding sign; feeling no difference would challenge adding the lip term. |
| *Oṃ maṇi padme hūṃ* (Sanskrit vs. Tibetan) & *So Haṃ* | Sustained vowels and hums hold the rhythm while `ṇi/ni` rises to 85% and `me/pe` sits at 70%; Sanskrit *pad* drops to 2.5% while Tibetan *pe* stays high at 70%. | Feeling *pad* and *pe* move identically, or feeling stops dominate the rhythm, would challenge the height and beat-weight rules. |
| Body → Mantra suggestions | Chantable syllables and hums cover 0–100% cleanly without bare stops. | Practicing a suggested syllable and reliably feeling it in a different region points to where the sound table needs revision. |

1. **Explore a sound beyond A–U–M.** Enter a mantra or sound, inspect its filled oval, rising/falling body line, and live **Frequency** view together.
2. **Practice it in the body.** Step away from the screen or sit with the map—silently in the mind or aloud—and notice whether the felt movement matches what the map predicts.
3. **Share what happened directly.** Practitioners do **not** report phenomena inside the tool. Talk directly with the project owner about what matched, what felt different, or what the actual map looks like for that sound, so the equations and code can be refined explicitly.

## Readings and preserved editions

The [Māṇḍūkya Upaniṣad, verse 8](https://www.franpritchett.com/00indciv/04upan/txt_mandukya_upan.html) discusses Om in terms of A, U and M. The geometry comes from a personal observation. Studio uses that three-part reading for `ॐ`, `Aum`, `Om` and `Ohm`. Enter `ओम्` or `/om/` to compare O followed by M, and `oṃ` for the nasal mark.

[Previous outline release](https://6d351b6f-lissajous-mantras.kilani-ramsey.workers.dev/) · [Previous Spectrum](https://www.ramseykilani.ca/mantras/?map=spectrum) · [Earlier Studio](https://www.ramseykilani.ca/mantras/?map=legacy) · [Classic archive](https://github.com/ramseykilani/Lissajous-Mantras/tree/dd8e1b202f22bab25909a46a131b6325ca12769b/classic)

The calculation runs through [the sweep](src/math/sweep.ts), [ellipse geometry](src/math/ellipse.ts) and [Fourier transform](src/math/fourier.ts). See [the ordered search](src/studio/axis-fit.ts) and [acceptance checks](PROJECT_INTENT.md#checks-that-carry-the-intent-into-code) for how to test both directions.
