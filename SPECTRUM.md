# Spectrum model

This previous release remains available for comparison. [Studio’s current model](HYPOTHESIS.md) follows a continuous, filled movement with A, U and M as optional markers. Its Fourier view reconstructs motion over time. This earlier model analyzes spatial energy.

The instructions below refer to [Studio with Spectrum selected](https://www.ramseykilani.ca/mantras/?map=spectrum). In this edition s is a location in the spatial spectrum. The [current shape coordinate](HYPOTHESIS.md#how-other-sounds-enter-the-experiment) follows a different rule. Source paths refer to the [working copy containing Spectrum](README.md#which-version-am-i-looking-at).

[Open A–U–M](https://www.ramseykilani.ca/mantras/?map=spectrum&view=spectrum) · [Earlier Studio](https://www.ramseykilani.ca/mantras/?map=legacy) · [Classic with the same spectrum](https://www.ramseykilani.ca/mantras/classic/?map=spectrum)

One dimensionless coordinate, `s ∈ [0,1]`, links sound, position, wavelength, reflection prompts and geometry. The diagram explores a proposed correspondence. The equations calculate its consequences. They cannot establish where anyone will feel a vibration or infer an autonomic state.

## Three experiments

1. Hold **a**, **u** and **m** in Studio. Open **Spectrum** and try **3**, **7** and **∞**. Select a bar, move the slider or explore one of the 60 sound states. The graph shows shares of integrated energy. The moving dot gives the instantaneous position.
2. Choose **Edit as a body path** on A–U–M, then **Fit one seed to these points**. Compare **Current phrase** and **Fitted seed**. The base map recovers ॐ with zero anchor error. The gold target peaks can still differ from the integrated curve. A spoken transition takes time between peaks.
3. In **Hum**, keep the same low and high Hz for two takes. At 100 and 200 Hz, the midpoint is about 141.4 Hz. A steady 150 Hz lands at 58.5%. Uncheck the fixed range to center each take separately. Use **Sound settings → Glide → 0** to compare the vowel colors at a fixed guide pitch. The guide is synthetic. Only input audio supplies a pitch estimate.

This comparison opens on the 45° Orbit. Weave and 3D add view transforms. **Compare → Earlier Studio** shows the previous mapping alongside the current one. Classic still opens on its original model. **Classic / Spectrum** below its spine changes models in place. Old saves retain their model. Reports from the two Studio models stay separate. Trying a sound or using a fitted seed opens a text draft on the base map. Undo restores the prior edit.

## What comes from observations

Pitch and articulation are separate inputs. Vocal-fold vibration and vocal-tract filtering can interact. The [source–filter study](https://pmc.ncbi.nlm.nih.gov/articles/PMC2689615/) discusses that interaction. Studies of [chest-wall vibration](https://pubmed.ncbi.nlm.nih.gov/6645456/) and [facial vibration during singing](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2015.01682/full) investigate particular body sites. These observations do not supply a universal frequency map for the spine.

To test predictions, **Personal map → Check your map** compares five sounds at fixed pitch with the predicted positions hidden. Studio scores both maps before learning from this round. Repeat the same set on another day, compare errors and record when nothing is felt. This is a check on personal consistency. It cannot validate a physiological mechanism. No recording is saved.

## Shared coordinate

`src/math/normalized.ts` contains `projectNormalizedCoordinate(s)`. Finite values are clamped at the endpoints. Intervals include their left boundary. The last includes 1. The same mapping drives both spectrum views. The older instruments intentionally retain their previous projection when selected.

| Start | Body region | Prompt for location |
| ---: | --- | --- |
| 0 | Root | Pelvic floor, perineum |
| .15 | Sacral | Lower belly, hips |
| .30 | Solar | Solar plexus, diaphragm, navel |
| .45 | Heart | Sternum, thoracic cavity |
| .60 | Throat | Pharynx, cervical spine |
| .75 | Brow | Jaw, hard palate, nasal mask |
| .90 | Crown | Cranium, crown |

The articulatory bands start at 0, .25, .45, .60 and .80. They cover rounded and back sounds, retroflex and dental sounds, open sounds, velar and palatal releases, then high front vowels and nasals. The [Sanskrit sound system](https://www.learnsanskrit.org/vyakarana/sounds/introduction/) motivates the distinctions in the registry (`src/phonetics/registry.ts`). The order within each band and its association with the body are modeling choices. The 60 states include extra letters supported by the existing parser. Within each band, centers are equally spaced, with half cells at the internal boundaries. The spectrum starts at ū and ends at ṃ. The widest gap between adjacent centers is .0375, so any target is within .01875 of a center. Some isolated consonants are brief releases.

The older registry field `target.s` denotes mouth place. The shared position is `frame.focus`. The default spectrum assigns the same position to each occurrence of a sound. Reports can shift a whole syllable in the personal map. Reflection prompts are weighted linearly at 0, .5 and 1 and invite attention to grounding, connection and equanimity. They never change the solver or measure a feeling.

- **Optical** — `λ = 700 − 320s` nm. `src/math/optics.ts` interpolates the CIE 2° observer at 1 nm spacing for unit spectral power. The [D65 conversion matrix](https://www.w3.org/TR/css-color-4/#color-conversion-code) yields linear sRGB. The inspector preserves negative channels. For the swatch only, divide by the positive peak, clip negatives and apply the sRGB transfer function. Brightness is adjusted and out-of-gamut colors are approximations. A screen cannot emit every monochromatic color.
- **Pitch** — `s = clamp(log(f / low) / log(high / low))`. Fixed Hum limits start at 100–200 Hz and are editable within the detector range of 65–650 Hz. Out-of-range samples are counted. These limits are independent of the guide. Studio's guide uses a user-set geometric midpoint and glide in semitones. Classic's optional Spectrum drone spans 100–200 Hz. None of these limits represents a universal human range.
- **Geometry** — relative rates `rₓ = 1 + 2s` and `rᵧ = 3 − 2s`, phase offset `φ = πs` and aspect `Aₓ / Aᵧ = 2^(2s−1)`. The larger axis is normalized to 1. `src/math/curve.ts` integrates the rates over the raised-cosine path to get each carrier phase. The orbit freezes the local rates across two carrier periods, centered at the moving dot. A fractional ratio can leave the trace open. History affects the accumulated phases.

## Basis, field and energy

`src/math/basis.ts` samples 256 points `sⱼ = j/255` including both endpoints. Vectors have unit discrete L² norm. Each sample stores amplitude with its quadrature weight already included. The starting Gaussian width is the nearest center spacing times `.48 + .14 × openness + .055 × aspiration − .025 × nasal`. This is an adjustable precision convention in the model.

Overlapping Gaussians are linearly independent here but have nonzero inner products. We apply [symmetric polar orthogonalization](https://nhigham.com/2020/07/28/what-is-the-polar-decomposition/) to the matrix of rows G. The result `Q = (GGᵀ)^(−1/2) G` has localized real rows ψᵢ with small signed tails. The iteration checks `max |QQᵀ − I| < 10⁻¹²`. These rows form a basis for a 60-dimensional subspace of the 256-sample space. Orthogonality is a property of the constructed vectors.

The moving field is `Ψ(t) = Σ cᵢ(t) ψᵢ`. At a sound center, one coefficient carries all instantaneous power. Between neighboring centers, the coefficients have magnitudes `E(t)√(1−u)` and `E(t)√u`, where u is the local fraction and E(t) the animation envelope. Even and odd indices differ by a quarter turn. Intermediate states represent travel along the scale. They do not add letters to the text. A multi-sound seed can be coherent yet broad.

`src/math/decomposition.ts` integrates `|Ψⱼ(t)|²` over normalized time. Adjacent coefficients are in quadrature, so the cross term vanishes both in space and after a real orthonormal transform. Integration splits at every crossed center and style transition and uses ten-point Gauss–Legendre quadrature. The **Fourier power** graph integrates the squared modulus after an [orthonormal DCT-II](https://docs.scipy.org/doc/scipy/reference/generated/scipy.fft.dct.html). Reflection at the ends keeps root and crown distinct. The mode index k measures spatial detail. This is different from the microphone FFT in Hz.

Every view sums sample masses. The 3-band cuts are .33 and .66. The 7-band intervals are equal and labeled at `(k + .5)/7`. The named regions above have their own boundaries. ∞ shows all 256 points. Older files use the value 101 to encode the fine selector. No position, note or coherence score changes with the display resolution.

### Coherence

- **Focus** is `max(0, 1 − √(12 Var(s)))` under the normalized spatial distribution. A spread as broad as uniform scores zero.
- **Continuity** is the fraction of trajectory variance in the first two changing temporal cosine modes. These moments are integrated analytically across every segment. A stationary, sounding path scores 1.
- **Coherence** is `1 − (1 − focus)(1 − continuity)`. It rewards a concentrated state or a smooth sweep. It can also score a simple everyday word highly. Long repeated patterns can score lower because this definition measures the whole phrase. Original text, tradition and language never enter the formula.

## Inverse search

`src/math/synthesis.ts` forms each target amplitude g from a unit Gaussian at the requested position, with width from the nearest basis kernel. Squared intensity gives normalized weights w. The summed target is `Σ wₖ |gₖ|²`. An independent projection of its square root reports how much lies outside the basis span. The individual targets are kept in order because total energy discards order.

The single-sequence solver minimizes `Σ wₖ (1 − |⟨gₖ, ψᵢ⟩|² + 4(sᵢ − sₖ)²)`. The first term is the least-squares residual with the best scalar coefficient. The second breaks distant near-ties by position. Within `4/255²` of the best loss, the solver chooses the highest full-trajectory coherence, then the lower loss. It searches all 60 individual states, 560 onset–vowel or vowel–nasal pairs, or 2,857 three-part candidates including the separate A–U–M reading. Reported anchor error is the intensity-weighted RMS distance in percentage points. Exact fits are possible only for supported sequences.

Studio also optimizes a longer phrase across one to seven points. Its dynamic program (`src/studio/inverse.ts`) uses 34 onsets × 14 vowels × 4 endings, including an open ending. Projection error, distance, depth, preference and transition costs remain visible in **All sounds**. A pinned spelling can override the proposed match.

**Export → CSV** writes the full 256 positions, wavelengths, relative harmonic parameters, integrated masses, normalized shares and optional target shares. The last three columns use a separate Fourier index. Position j and mode k share a row only for convenience.

## Data credit and reproducibility

CIE 2019, [Colour-matching functions of CIE 1931 standard colorimetric observer](https://doi.org/10.25039/CIE.DS.xvudnb9b), International Commission on Illumination (CIE), Vienna, AT, DOI 10.25039/CIE.DS.xvudnb9b. The unchanged CSV (`src/math/CIE_xyz_1931_2deg.csv`) is distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The [published metadata](https://files.cie.co.at/Publications-datasets/CIE_xyz_1931_2deg.csv_metadata.json) gives SHA-256 `fa663e3535a7e0763a745993a1f0a192eb0275ac46ad2d1befd7626841e713c1`. The app interpolates the data and converts it for display as described above.

In a Studio checkout, run `npm test` for the numerical checks and `npm run build` for both applications. The dev server exposes `/tests/studio.html` and `/tests/audio.html` for silent in-memory browser checks.
