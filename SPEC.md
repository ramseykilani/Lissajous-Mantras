# Lissajous Mantras · Classic model and implementation

## Scope

This document describes the bidirectional [Classic edition](https://www.ramseykilani.ca/mantras/classic/). The [first visualizer's specification](https://github.com/ramseykilani/Lissajous-Mantras/blob/57062b2d02b183dc77577126e8a856b1da85bde9/SPEC.md) predates the body editor. [The working hypothesis](HYPOTHESIS.md) explains the continuous movement, filled area and inverse Fourier transform used in Studio. [Spectrum](SPECTRUM.md) covers the earlier normalized coordinate model available in both editions.

This is a deterministic visualization of articulatory targets with a personal attention map. It uses a feature projection. There is no measured acoustic signal to decompose, and the vertical coordinates are chosen design values. The mapping is many-to-one. A saved performance carries information that a written syllable cannot.

## Input and timing

The Devanagari parser handles inherent a, mātrās, virāma, clusters, visarga, anusvāra and candrabindu, the ॐ ligature, nukta loanwords, candra vowels, ळ, avagraha and danda. It skips Vedic accents, joiners and digits. Unknown symbols are reported. Unknown Devanagari letters receive a neutral target. Empty or entirely unparsed input uses the original ॐ fallback.

The current Classic release shares its [preset readings](PRONUNCIATION.md) with Studio. Titles select a spoken sequence before generic transliteration. The parser uses longest matches for IAST and IPA and a Devanagari approximation for the base gestures. Use /…/ or […] to distinguish IPA /j/ from IAST j. The IPA inventory lives in `src/phonetics/notation.ts`. For example, /tɕ/ and /tʃ/ share च. Vocalic ṛ wins the IAST collision with the loanword flap ड़, available directly or as /ɽ/. Standalone aum is treated as ॐ. A selected reading can resolve a nasal before g as [ŋ] or a final ṃ as [m]. Such cases are explicit in `src/phonetics/recitations.ts`. The general parser does not infer every sandhi or language-specific schwa deletion.

Each utterance has silent endpoints. Target centers are spaced by the mean of their two adjacent beat lengths and normalized to [0,1]. Short vowels and silence carry 1 beat, long vowels 2, nasals 1.35, other consonants 0.64 + 0.32h. Duration changes the speed of the entire score. For an isolated sound normalization removes absolute duration information, so long vowels also get a phase adjustment.

## Continuous model

Let u run from 0 to 1 between neighboring targets. Blend each coefficient with a raised cosine (1 − cos πu)/2. For voicing g and aspiration h use the same blend with u replaced by clamp((u − 0.2)/0.6, 0, 1). This preserves flat shoulders around the targets. These trigonometric splines have zero slope on both sides of every join. These flat joins belong to Classic. Studio’s continuous sweep passes through intermediate markers without slowing down for each one.

- **Sthāna s** runs from velar 0 through palatal 0.25, retroflex 0.5 and dental 0.75 to labial 1. Intermediate values represent mixed places. In the current Studio equations this place variable is called L.
- **Prayatna p** runs from closure 0, nasal aperture 0.05, semivowel 0.3 and fricative 0.6 to vowel 1.
- **Ghoṣa g** controls harmonic ripples, energy, stroke weight and glow.
- **Prāṇa h** expands an aspirated target's time, accelerates phase during attack and adds a halo and breath noise.
- **Nasality n** lengthens sustain and damps the envelope. A final nasal approaches horizontal closure. The final interval holds the last damping factor as energy tends to zero.

Let q be the interpolated registry phase plus any performance offsets, B the interpolated energy, and d the damping factor (normally n). For M nonsilent targets the display carrier makes N = max(5, 2M) cycles. With z = θ + φ the exact implemented model is

```text
D  = clamp(q − 0.12s, −0.25, 0.25)
Ax = [s + 0.16(1 − s)p] (1 − 0.28Dp)
Ay = [1 − s(1 − p)] (1 − 0.10Dp)
E  = B (1 − 0.19d) [1 − 0.12(1 − g) + 0.08h]
φ  = q + sπ/2 + 0.58h − 0.24n
X  = E [Ax sin(z) + 0.045(1 − g) sin(8z)]
Y  = E Ay [sin(z + π/2) + 0.085(1 − g) sin(9z)]
x  = X cos α − Y sin α
y  = X sin α + Y cos α
W  = (X + Y)/√2
```

The moving point uses θ = 2πNt. The bright orbit sweeps θ over one cycle at fixed t and the faint contours sample the score throughout the breath. View rotation α is π/4 or 0. The unrolled wave W is independent of view rotation and equals y at π/4. The alternative aspect graph is 4 atan2(Ay, Ax)/π − 1. The labels follow the closest nonsilent target. The drone uses the same interpolated parameters at audible frequencies with two bandpass formants and a filtered noise source.

## Attention and inverse calibration

The forward model identifies a register using the release, its following vowel and a nasal coda when present. For isolated sounds it uses the vowel family, nasal type or articulatory place. The illustrative register centers are 0.125, 0.35, 0.55, 0.75, 0.925. The interpolated focus F(t) follows the trajectory. For K nodes at heights j/(K−1), integrate the following kernel by midpoint quadrature over one cycle and normalize by the largest bin.

```text
σ = max(0.066, 0.42/(K−1))
attention(t, y) = E(t)² exp(−0.5 ((F(t) − y)/σ)²)
```

Three regions and seven traditional labels are overlays on the same axis. The fine view interpolates 101 color stops. The cursor and editable heights retain continuous coordinates. The height slider steps by 0.001.

At neutral tuning, the following default seeds apply. Each lower bound is inclusive. The last interval includes 1.

| Height | Region | Tight | Heavy | Unsettled |
|---|---|---|---|---|
| 0–0.25 | Pelvis and belly | vauṃ | bhoṃ | bum |
| 0.25–0.45 | Solar plexus | rāṃ | ḍhaṃ | ḍom |
| 0.45–0.65 | Chest | yāṃ | dhaṃ | dam |
| 0.65–0.85 | Throat and jaw | gaiṃ | kheṃ | kem |
| 0.85–1 | Brow and crown | ñīṅ | jhīṅ | jim |

For priority i, generate onset, nucleus and coda. Their focus targets are clamp(y − dr), y, clamp(y + dr), where r = 0.035 + 0.075w, w is the intensity and d is +1 for heavy and −1 otherwise. Intensity scales energy by 0.6 + 0.4w and duration by 1 + 0.55w. The outer sounds use 86% of nucleus strength. The offset from the register center also adjusts phase. Unsettled holds the final m for 1.85 times the usual beats. In a three-syllable extension, extra repetitions are progressively softer and lengthen the coda.

Phase tuning shifts the selected register by up to two rows. Openness selects a nearby vowel and aspiration selects an aspirated or plain release. The sliders also vary continuous coefficients between spelling changes. Fine tuning can deliberately move a spelling outside its original register. The performed focus still visits the user's height at each nucleus. Re-entering an untuned seed as text normally recovers its region. Only the full profile restores exact coordinates, intensity, ordering, tuning and feedback.

## Source map

These paths refer to the [working copy that includes Classic](README.md#which-version-am-i-looking-at).

| Module | Responsibility |
|---|---|
| `src/phonetics/` | Script input, spelling, registry, target timing |
| `src/math/curve.ts` | Trajectory, rotated orbit, wave and feature projection |
| `src/math/somatic.ts` | Bidirectional calibration, syllable construction, pronunciation cues |
| `src/render/` | Canvas, spectrum overlay, interactive spine and GIF |
| `src/audio.ts`, `src/player.ts` | Audio graph and common clock |
| `src/profiles.ts`, `src/main.ts` | Import validation, library, UI and modes |
