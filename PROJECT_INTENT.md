# What this instrument is meant to test

This is the design record for [Studio](https://www.ramseykilani.ca/mantras/). It preserves the project owner’s clarifications from December 2026. The short quotations describe the experience and the question. The [working hypothesis](HYPOTHESIS.md) records how we currently model them.

**Start with the observation.** Preserve what the owner described, make the mathematical choices explicit and leave room for the next observation to disagree. Earlier specifications explain why the comparison views exist. They do not settle a conflict with a later clarification.

## The primary observation

> “The whole point of this website is essentially to test our hypotheses.”

> “It's the pearls along the string.”

> “A and U and M is a digital representation of an analog thing that exists independent of those letters.”

The person can encounter the movement in meditation, silently in the mind, or through a voice. A mantra or an image of a deity can point to something ineffable. Even a continuous drawing or a frequency construction is a map of it. The goal is the most precise, reproducible description we can make while preserving the possibility of disagreement with experience.

> “To be clear the pitch of the voice in hertz is also a map.”

> “And what I want to produce is the most objective map of this ineffable thing.”

The proposed normalized frequency description runs between 0 and 1. The owner asked whether a set of spectral points could reconstruct the movement through an inverse Fourier transform, and left the mathematics open. Preserve that question. A spatial path, a distribution of visited positions and the temporal Fourier coefficients of an encoded movement contain different information.

> “That the horizontal line is actually equivalent to the vertical line because both of them are silence.”

> “That area is the feeling of it.”

AUM opens from no area through something extremely tall and thin, becomes a circle, grows wide and thin, then vanishes. Both apparent lines are limits. The area disappears at the limit. The movement passes continuously through the labels. A quiet interval between complete repetitions gives the person time to follow along.

## Clarified purpose: an external practice & hypothesis map

> “So since the universe is non-dual the way I'm thinking of this is as an external tool to help you with your interoceptive practice. That if my hypothesis is right that this is an accurate map to how things work, but that what I need to do with my interoceptive practice and with other people's interoceptive practice is figure out is this the actual map and what does the actual map look like.”

> “For now this is just a tool to test my hypothesis on other sounds and then I can go practice the other sound and see does what the map is telling me map to what I am feeling. And then if it does then great I can continue to use that map to enhance my practice in the same way that I can look at other maps and help those enhance my practice.”

The instrument works in **two ways**:

1. **An external aid to interoceptive practice.** If the mathematical map is accurate, seeing what the math looks like helps guide and deepen practice alongside the other traditional aspects of a mantra.
2. **A hypothesis engine for extrapolating to all other sounds.** Interoceptive practice on Om gave the owner a new map of it: the oval → circle → oval. The tool should express that map in multiple mathematical forms—the oval-to-circle-to-oval, a line moving up and down the body, frequency/Fourier views, and any other faithful mathematical forms—and extend it to **all other sounds a person can make**, so practitioners can take those predictions into their body and check whether experience matches the map.

### All aspects of a mantra point to the same thing — and this tool's specific scope

Traditional mantra practice engages every aspect of the mantra together: making/imagining the sound, feeling how it moves through the body, holding the native script or symbol, knowing the words/meaning in your own language, and sitting with the traditional deity image when doing a deity practice. All of these are parallel maps pointing toward the same ineffable experience, and the mathematical/frequency form is the owner’s attempt at the closest objective map currently available.

> “I want this to be a tool specifically to take you from the mantra to the math and then the math to the mantra and the feel in the body. I was describing those other aspects of the mantra visualization practice just so you could understand what I meant by all of those things are different maps. We don't need to include all of the maps in this tool.”

**Scope boundary:** Keep this tool focused specifically on **Mantra ↔ Math ↔ Feel in the body** (sound/script, mathematical forms, and bodily movement). Do **not** expand the app to include English translations or deity imagery—those remain parallel external practice maps outside this tool.

### No in-app phenomenon reporting

> “I don't want people to report the phenomena inside the tool. They'll report it by talking to me and then we will go and change the code or something.”

**Superseding earlier in-app logging proposals:** People should **not** be asked to log or score interoceptive reports inside the website. Testing happens in actual practice—mentally or aloud—and feedback comes through direct conversation with the owner, who then iterates on the model and code. Current Studio removes in-app reporting buttons and flows (*Test without hints*, *Test this path*, *My observations*, post-practice *Record this path*); older comparison editions (`?map=spectrum` and `?map=legacy`) keep their historical behavior untouched.

### Replaying a saved mantra

The owner wants the resonance model to apply to saved Studio compositions, including **Compare saved take**. Keep the saved sounds and evaluate their motion with the current rules. A change in the prediction after a model update is expected. Earlier Studio and Spectrum remain separate comparison maps.

### Retiring Classic

> “We don't need to keep classic support.”

The owner retired the standalone Classic edition after the Studio merge. The [last Classic entry point](https://github.com/ramseykilani/Lissajous-Mantras/tree/dd8e1b202f22bab25909a46a131b6325ca12769b/classic) remains in Git. Publish Studio alone, including in the offline package. Direct old Classic bookmarks to Studio. Leave the old browser library untouched. Sound pairs follow the selected Studio map. Keep Spectrum, Earlier Studio and comparisons between saved compositions available.

### Rising Om is the settled basis

> “I agree that I don't think we should be trying contrary observations for direction. … Because ancient texts already tell us how Om should feel. And I'm pretty sure that aligns with what I remember feeling. That one does seem correct to me and we can use that as the basis for the rest of the project.”

**Settled foundation:** Rising Om (moving upward along the body through A → U → M as the filled oval opens tall, passes through a circle, widens, and vanishes) aligns with both ancient textual accounts and the owner’s own interoceptive experience. Treat rising Om as the **fixed basis** for the rest of the project rather than spending complexity testing contrary directions for Om. The open empirical question is how to extend that Om map faithfully to **other sounds**, and what mathematical forms best capture what is actually felt in the body.

## What would count as learning something?

Keep the distinction between what a practitioner **aims** to explore (a target or mantra), what the **mathematical rule predicts**, and what the practitioner **actually feels in practice**.

1. **Mantra → Body (primary loop).** Enter or select another sound or mantra, inspect what the mathematical map predicts (filled oval, rising/falling body line, and live synchronized complex Fourier/frequency view), then practice it in the body—mentally or aloud—and check whether experience matches the map.
2. **Body → Mantra (inverse loop).** Start with a felt movement or ordered body path, see what chantable vowels, syllables, or sustained hums the rule predicts would evoke it, then practice that sound in the body to test whether it actually brings attention there.
3. **Iterate the map through conversation and practice.** When practice reveals a mismatch—or clarifies what the real map looks like for other sounds—discuss what was felt and update the equations and code explicitly, documenting each modeling assumption in [HYPOTHESIS.md](HYPOTHESIS.md).

## How the earlier requests fit together

The original inverse-transform brief proposed using place, opening, voicing, aspiration and nasality to move between a spoken phrase and one to three felt knots. It also asked for ordered targets, grip, intensity, feedback and a way to revisit an experiment. [Classic](SPEC.md) records that first bidirectional approach. [Studio](STUDIO.md) can keep a longer timed path and fit one seed to a shorter sequence.

The later 0–1 spectrum proposal asked whether one coordinate could relate sound, body, color, emotion and harmonic geometry. [Spectrum](SPECTRUM.md) preserves that experiment, its constructed basis and spatial energy. The current question is about a **movement over time**. Its order and direction would be lost in an unordered collection of positions.

| Earlier request | What to retain | What changed after review |
| --- | --- | --- |
| Bidirectional build spec | Devanagari, IAST and IPA, the articulatory inventory, ordered body points, pronunciation cues, playback, and both directions (Sound → Body and Body → Sound) | The original 45° trace, standalone sine wave and fixed anatomical assignments are historical proposals. Current Studio starts with the reported motion of Om. |
| Go deeper while keeping the old tool | Keep Studio, Spectrum and Earlier Studio available. Classic now lives in Git. Retain Om, Aum, Aim, Aiṃ, Amen and the other sound comparisons. | An earlier rendering has no special authority. The three supplied screenshots are examples of what went wrong. Their extra loops, diagonal strokes and traced outlines should not guide the default image. |
| Normalized spectrum and basis engine | A shared 0–1 model, body range, 3 and 7 bands, continuous view, color, and reproducible forward and inverse calculations | The earlier phoneme bands conflict with the later AUM observation. Preserve Spectrum separately. Changing the number of displayed bands must not change a given movement. |
| Geometry review | A tall opening, a circle, a wide closing and a reversible body prediction | The later clarification replaces visible terminal lines and per-letter timing with an area that vanishes at both ends. It applies to other phrases too. |
| Frequency clarification | The model must work in the mind, with the guide muted and without a microphone. It must expose the information needed for inversion. | Hertz describes an optional vocal realization. The normalized coordinate and live synchronized complex Fourier representation are candidate mathematical maps. |
| In-app introspective logging | Clear predictions you can take directly into mental or voiced interoceptive practice, and rising Om as the fixed basis | **Superseded (Dec 23, 2026):** Removed from current Studio. Practitioners share what they feel directly with the owner to guide code and model updates. Do not spend complexity testing contrary directions for Om. |
| Ease of use | A clear first view without a required tutorial. Keep deeper inspection optional. | A new layer of controls is useful only if it helps the person move between mantra, math and bodily feel. |

## OM, direction and different ways of marking the same movement

> “That AUM is just a more detailed map to help people though but that OM is a more simple one that plots the trajectory essentially.”

The original request for **one flat fill** was about preserving the area. A shaded bubble suggests lighting and curvature unrelated to felt area. The later visual clarification below allows pigment variation within that same two-dimensional boundary. The AUM, OM and unlettered views must agree frame by frame. The owner clarified that Studio has one **ॐ Om** entry. Standalone Om, Ohm, Aum, Oṃ, Oṁ, ओम्, ओं and ओँ all open that same full sweep. Preserve the opening vowel of longer recitations and explicit phonetic input such as [om].

The owner asked whether the two Fourier components themselves could be O and M. Treat this as a question to test. In the current encoding the fixed and rotating terms both contribute throughout. O and M can instead identify two timed observations of the sum. They recover the whole curve if we already know the two frequencies and retain magnitude and phase. Record those assumptions so a later representation can challenge them.

**Settled basis.** Rising AUM is the fixed anchor for the project, grounded in both ancient texts and the owner’s interoceptive experience. The earlier downward and belly-to-head defaults are superseded. Use the entire normalized body scale by default. A narrower projection of 16–92% accidentally kept every phrase between the sacral and brow regions. A shorter range remains an explicit experiment. Do not stretch each word to fill the available range.

**Sanskrit should be Sanskrit (uniform rigor across every sound).** Every Sanskrit `Om` (`ॐ` / `oṃ`) follows the same `A–U–M` sweep (`2.5% → 50% → 97.5%`), whether standalone or opening a longer Sanskrit mantra (*oṃ namaḥ śivāya*, *oṃ maṇi padme hūṃ*, *oṃ gaṃ gaṇapataye namaḥ*, *oṃ namo bhagavate vāsudevāya*), flowing directly into the next syllable as one continuous piece with no gap between words. Offer both the Sanskrit *oṃ maṇi padme hūṃ* and the Tibetan practice reading *om mani pemé hung* (Tibetan keeps its own `om` reading), while keeping literal `ओम्` / `ओं` / `/om/` available for explicit comparison. Derive shapes from the sounded sequence through the acoustic-resonance and Sanskrit *Śikṣā* inventory. Preserve native spelling, IPA cues and any limits of a proxy. Do the same for Japanese 無 and short मु, chakra bījas (*laṃ, vaṃ, raṃ, yaṃ, haṃ*), and *so haṃ*. Everyday phonetic Latin spelling (such as `sh`, `aa`, `ee`, `oo`, final `ng`, `w`) is supported alongside Devanagari, IAST, and IPA.

> “I think the yogis were making this math even if they didn't know it when they made Sanskrit. I'm pretty sure they included the math there for us. We don't have to invent the math.”

**Derive the math from Sanskrit’s orthogonal sound structure.** Rather than inventing ad-hoc geometric rules for area, radius, or transitions, look first to the orthogonal axes already built into Sanskrit phonology (*sthāna* place of articulation, *ābhyantara prayatna* openness/closure, *anunāsika* nasal resonance, *ghoṣa* voicing, *prāṇa* breath/aspiration, and *mātrā* duration).

**Keep pronunciation testable.** The owner asked for lip rounding in the math and an audit of every existing reading. Preserve the source language, the selected recitation and its translation into base gestures. Follow the actual pronunciation when spelling and recitation differ. The [catalogue](PRONUNCIATION.md) links the evidence. The acoustic lip-rounding direction (rounding lowers body height / unrounding raises height) and the compression midpoint are implementation hypotheses to test in practice.

**Make a large repertoire easy to explore.** The owner asked for a much broader selection of common Hindu and Buddhist mantras, together with repeated phrases from other traditions. Studio groups them by practice and identifies the language of each reading. Search can use familiar spellings and titles, but the original text, sound choices and sources belong to the selected reading. Keep the chooser distinct from the personal library. A name, prayer or refrain can be used in repetition without recasting its tradition.

The owner specifically requested “Vasudara” and “kurukulle” and nearby practices. Keep Vasudhārā and Kurukullā together in the Buddhist list, with related short invocations nearby. A familiar name should find the available readings. Choosing a different ending or language changes the actual sounds sent to the same model. The choice of a default reading is editorial and other lineages may differ.

**The rest belongs between repetitions.** Give the listener one second by default at the end of the whole selection. Changing the rest must leave the continuous path, spectrum, letter times and ratings inside a pass unchanged.

**Smooth unbroken wave motion beyond standalone Om.** Standalone AUM (and its exact time-reverse M–U–A) preserves exact constant angular speed (`s = 1 − t`, `area = sin(πt)`). Multi-syllable mantras flow continuously as one unbroken wave with no gaps between words, using phonetic beat pacing and smooth shifted half-sine turns (`(1 − cos(πu))/2`, with monotone cubic Hermite tangents through monotonic runs) so the motion follows how the mouth and vocal tract actually turn around without sharp triangle corners. Consonant constriction follows Sanskrit *ābhyantara prayatna*, *anunāsika*, and *ghoṣa* so stops and approximants narrow smoothly instead of flashing full-area circles during transitions. A non-syllabic glide stays with its vowel. Lexical stress and tone belong to the selected reading without altering body height.

The owner also asked about seven chakras, three Daoist fields, other traditions, and what lies outside the outer markers. Keep the guides separate from the movement. Compare their named regions side by side, preserve the unbinned view and explain where the drawing ends. Avoid inferring unseen centers from an artifact of binning. The suggestion that Zen Mu nearly reverses Om deserves a direct comparison with a time-reversed sweep, including a clear account of where the approximation stops.

## Visual direction for Studio

> “Let's really rethink the whole layout. I want this to feel beautiful and meditative.”

The owner asked for a quieter visual experience, rejected the teal palette, gradients and dotted rendering of the seated person, and asked for a review of real screenshots. Let one movement hold attention. Keep the drawing legible, and make the analytical controls available when someone wants to inspect the prediction.

> “I feel like these could all be one view because even when you're meditating you do want to see all these things at the same time.”

The owner liked the ink landscape and seated drawing. Meditate, Body map and Explore split one movement across three screens. Show the shape, predicted body height, **stationary-phase carrier-wave Fourier spectrum** (aligned beside the body to show the primary body heights / chakras energized by the wave), pronunciation cue and timeline together in Studio and during practice. Details can reveal additional controls in place. Keep the name beside the person, with one moving marker. A landmark name can change without the point snapping to that landmark. Numbered targets belong to the body editor.

The owner also asked for variation within the solid color and ruled out a glossy gradient. Keep the fibers and pools of ink still as the ellipse changes shape. The texture conveys no additional quantity. Keep the interior filled and both zero-area endpoints clear. The landscape remains optional.

> “I feel like intuitively those should be going in the same direction.”

Show **Body height** by default. In the full AUM pass the line and the point on the back rise together. Keep the descending **Shape s** plot available to inspect the aspect of the very same figure.

> “The chakras should not tell us where the colors are.”

The owner asked to keep the wash and change its color continuously from the lowest visible frequency at the root to the highest at the crown. Use the absolute predicted body height on a single 0–1 scale. Give equal increments of height equal increments of optical frequency. A named place samples the scale at its own height. Colors may differ from customary associations. Keep the moving color independent of the nearest name, the number of landmarks and the duration of the pass.

Show the optical frequency and wavelength alongside the drawing. Let a separate ruler inspect even the two silent limits. The selected limits and screen approximation are [display conventions](HYPOTHESIS.md#visible-light-as-a-guide-to-height). Retain the original vermilion wash as an option.

The owner asked for a dark mode after the watercolor design landed. Keep the same instrument in moonlight. Changing the paper and line work should leave the instant, the shape, the single point on the back and the height-derived pigment intact. Keep the landscape optional in both themes.

Give the seated man a close, even buzz cut across the top, back and sides in both portraits. Keep the crown aligned with the top of the body scale.

## Checks that carry the intent into code

Each live example has a corresponding check in this repository. Use [the local test instructions](README.md#checks) to run them or [compare a production build with the website release](README.md#reproduce-the-published-build).

| Check | What should happen | Studio verification |
| --- | --- | --- |
| Retire Classic | Old Classic addresses open Studio. Library, Compare, the guide and sound pairs offer Studio controls. Studio backups still import and replay. | `tests/studio.html`, `src/studio/storage.test.ts`, production and portable builds |
| Follow one pass | The drawing, point, cue and plot share one instant. Changing notation leaves the path intact. Texture stays fixed within the moving oval and its coverage matches a plain fill. | `tests/studio.html` and the [Studio walkthrough](STUDIO.md#find-your-way-around-studio) |
| [Read the carrier spectrum](https://www.ramseykilani.ca/mantras/?view=carrier) | The whole-pass curve shares the drawing’s vertical scale in Studio and Practice. Only its hairline moves. A change of guide or theme preserves the 257 power samples. Inspecting a peak leaves time untouched. | `tests/studio.html`, `src/math/sweep.test.ts`, [Body spectrum](STUDIO.md#body-spectrum) |
| Follow color by height | At U the rising plot, body marker and textured wash meet at 0.500 and 586.6 THz. Heart samples 0.540 and 602.8 THz. Changing the guide preserves both readings. A partial reversal retraces the same hues. | `src/studio/light.test.ts`, `tests/studio.html`, [light ruler](STUDIO.md#visible-light) |
| Switch the paper | Pause at U and switch themes. The wash keeps its pixels, the marker stays at 50% and the time remains paused. Check the same pose in Trail, 3D and Frequency. Reload to confirm the browser remembers the choice. | `src/studio/appearance.test.ts`, `tests/studio.html`, [Studio themes](STUDIO.md#light-and-dark-mode) |
| [Hide the letters](https://www.ramseykilani.ca/mantras/?view=sweep) | AUM, OM labels and no labels follow one path. No extra pause at the circle or a letter. Both endpoints have zero ink, including the outline, trace and guide dot. | `src/math/sweep.test.ts`, `tests/studio.html` |
| [Live Frequency & Fourier view](https://www.ramseykilani.ca/mantras/?lens=fourier) | The filled oval, rotating complex phase vectors and harmonic spectrum move in real time together. Two timed complex samples recover the full AUM sweep given its two frequencies. Removing phase changes it. | `src/math/sweep.test.ts`, `src/studio/centers.test.ts`, `tests/studio.html` |
| [Switch the body guide](https://www.ramseykilani.ca/mantras/?view=maps) | An overlay changes labels and groupings only. On the full rising scale A, U and M land at 2.5%, 50% and 97.5%. Changing guides leaves the vowel and bīja predictions intact. The outer limits remain silent. | `src/studio/centers.test.ts`, `src/studio/ellipse.test.ts` |
| [Browse a larger collection](STUDIO.md#find-a-reading) | Search for Gayatri, Tārā and שמע ישראל. Expand or collapse sections on a phone. Browsing leaves the composition untouched. Each reading has one home, a pronunciation guide and the same predicted path when entered by its supported title or spelling. | `src/studio/presets.test.ts`, `src/studio/pronunciation.test.ts`, `tests/studio.html` |
| Compare versions of one mantra | Search for Vasudara and Kurukulle. Each shows three Sanskrit formulas and a Tibetan practice reading. Try switching the ending from hrīḥ to hrīḥ svāhā or choosing a soha version. Check the script, opening gesture and final syllables in the guide. | `src/studio/presets.test.ts`, `src/studio/pronunciation.test.ts`, `tests/studio.html` |
| [Compare Sanskrit and Tibetan](https://www.ramseykilani.ca/mantras/?view=mani) | Sanskrit oṃ follows A–U–M and Tibetan om starts on rounded o. The Sanskrit a in ma recurs in pad. The Tibetan practice reading uses pe. Pasting a guide’s IPA preserves its syllables and motion. | `src/studio/recitations.test.ts`, `src/studio/pronunciation.test.ts` |
| [Compare Aum and Aiṃ](https://www.ramseykilani.ca/mantras/?pair=aum,ai-nasal) | Both close with the same `[m]` crown hum (97.5%), while `aiṃ` glides through `i` (12.5%) with phonetic pacing that differs from AUM. | `src/phonetics/comparisons.test.ts`, `src/studio/pronunciation.test.ts` |
| [Vary the lips on Mu](https://www.ramseykilani.ca/mantras/?view=mu) | Rounding lowers height and unrounding raises height. Rounded `[mu]` reaches the 50% circle, compressed `[mɯᵝ]` reaches 56.25%, and unrounded `[mɯ]` reaches 62.5%. None takes the whole return trip. | `src/studio/pronunciation.test.ts`, `tests/studio.html` |
| [Try the inverse](https://www.ramseykilani.ca/mantras/?mode=body) | Suggestions across 0–100% are chantable vowels, syllables or sustained hums (never unpronounceable bare stops). Every spelling reproduces its predicted positions. A suggestion can miss or tie another suggestion. | `src/studio/ellipse.test.ts`, `src/studio/pronunciation.test.ts` |
| [Repeat a selection](https://www.ramseykilani.ca/mantras/) | The optional rest separates whole passes, including solo repetitions. It leaves the path and timing within a pass unchanged. Optional pitch glide rises with AUM and stays invariant to body range settings. | `src/studio/audio.test.ts`, `src/math/sweep.test.ts`, `tests/studio.html` |

The [equations and experiment design](HYPOTHESIS.md) document the replaceable choices. Examples include the 2.5% inset, constant angular speed, equal vowel openness, lip weight, radius convention, complex encoding, finite sampling, interpolation and body limits. None was directly measured.

If a later request changes the observation, update this record and the checks together. If the intended experience is unclear, ask the project owner before choosing new geometry.
