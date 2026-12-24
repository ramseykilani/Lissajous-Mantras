# Lissajous Mantras

[Open Studio](https://www.ramseykilani.ca/mantras/) · [Try it without hints](https://www.ramseykilani.ca/mantras/?view=test) · [Open Classic](https://www.ramseykilani.ca/mantras/classic/)

**Working on the project?** Read the [agent guide](AGENTS.md) and [project intent](PROJECT_INTENT.md) first. The latter records what prompted the experiment and which earlier ideas changed after trying them.

## Why this exists

A mantra can be spoken or experienced entirely in the mind. This instrument tests how much of that movement a mathematical map can describe. The letters are pearls on a string. The string is the continuous path. Hide the letters and the path keeps moving.

In A–U–M a tall narrow shape opens through a circle, grows wide and disappears. The **filled area** represents the feeling. At either end it falls to zero. Nothing is drawn there and the clock keeps moving. The starting observation came from meditation.

Can the same rule predict where you feel another mantra? Can a felt path suggest sounds that take you there? The 0–1 scale is dimensionless. Voice pitch is an optional expression. A mathematical reconstruction can be exact while the correspondence with the body remains an open question.

| Question | Where to start |
| --- | --- |
| What did the owner experience? What should survive a redesign? | [Intent, decisions and acceptance checks](PROJECT_INTENT.md) |
| What is calculated? Where could the model be wrong? | [Working hypothesis, equations and experiments](HYPOTHESIS.md) |
| How do I use the two directions or save a report? | [Studio guide and privacy](STUDIO.md) |
| Which pronunciation does a title choose? | [Full pronunciation audit](PRONUNCIATION.md) and [Om, Aim, Amen and Mu](SOUNDS.md) |
| Why does an older picture look different? | [Classic equations](SPEC.md) and [previous Spectrum model](SPECTRUM.md) |

![The filled area rises and falls while position passes through three markers](examples/aum-geometry.svg)

[Studio](https://www.ramseykilani.ca/mantras/) · [No letters](https://www.ramseykilani.ca/mantras/?view=sweep) · [Fourier reconstruction](https://www.ramseykilani.ca/mantras/?view=fourier) · [Test without hints](https://www.ramseykilani.ca/mantras/?view=test) · [Set the range](https://www.ramseykilani.ca/mantras/?view=hypothesis)

[Two OM marks](https://www.ramseykilani.ca/mantras/?labels=om&view=fourier) · [Compare body maps](https://www.ramseykilani.ca/mantras/?view=maps) · [Does Mu reverse Aum?](https://www.ramseykilani.ca/mantras/?view=mu)

[Compare Sanskrit and Tibetan](https://www.ramseykilani.ca/mantras/?view=mani) · [Open Tibetan directly](https://www.ramseykilani.ca/mantras/?view=mani&reading=tibetan)

## Which version am I looking at?

This repository contains the source for [Studio](https://www.ramseykilani.ca/mantras/) and [Classic](https://www.ramseykilani.ca/mantras/classic/). The [release check](#reproduce-the-published-build) ties this snapshot to website revision `9142217`. The website and this repository have separate histories.

The [original README](https://github.com/ramseykilani/Lissajous-Mantras/blob/57062b2d02b183dc77577126e8a856b1da85bde9/README.md) and [original technical specification](https://github.com/ramseykilani/Lissajous-Mantras/blob/57062b2d02b183dc77577126e8a856b1da85bde9/SPEC.md) describe the earlier source at `57062b2`. Use those for its parser, preset tabs and renderer. The bidirectional Classic release came later.

[Older Workers site](https://lissajous-mantras.kilani-ramsey.workers.dev/) · [Previous body range](https://25abcace-lissajous-mantras.kilani-ramsey.workers.dev/) · [Previous filled sweep](https://121efcad-lissajous-mantras.kilani-ramsey.workers.dev/) · [Previous outline release](https://6d351b6f-lissajous-mantras.kilani-ramsey.workers.dev/) · [Previous Spectrum](https://www.ramseykilani.ca/mantras/?map=spectrum) · [Earlier Studio](https://www.ramseykilani.ca/mantras/?map=legacy)

| Edition | Development URL path | Entry points | Use it for |
| --- | --- | --- | --- |
| [Studio guide](STUDIO.md) | `/` | [HTML](index.html) · [TypeScript](src/studio/main.ts) | Draw a timed path in height and depth, enter a mantra or hum a contour. Compare suggestions and learn from your own reports. |
| [Classic model](SPEC.md) | `/classic/` | [HTML](classic/index.html) · [TypeScript](src/main.ts) | Revisit the previous one-to-three-knot instrument with its original controls, sound and library. |

Classic keeps its original calculations, library and controls. Both editions use the [spoken readings](PRONUNCIATION.md) and include [Om & Amen](SOUNDS.md).

This is a creative model for personal reflection. The map does not measure the body or predict therapeutic effects. Generated seeds are sound patterns and may have no Sanskrit meaning or traditional use.

## Run locally

```sh
npm ci
npm run dev
```

Open the URL Vite prints for Studio or append `/classic/` for Classic. For standalone copies run `npm run portable` and keep the two HTML files in `portable/` together. See [START.txt](examples/START.txt) for tips. For microphone access and consistent browser storage, use the local server.

### Reproduce the published build

From a clean checkout, use the committed lockfile. The reference build used Node.js 20.19.4 and npm 10.8.2 on Windows.

```sh
npm ci
npm test
npm run build
node scripts/verify-release.mjs
```

The [offline release check](scripts/verify-release.mjs) compares every file in `dist/` with the nine SHA-256 checksums for website release `9142217`. That includes both HTML pages before Cloudflare adds analytics. It reports missing, changed or extra files. A later change to the app can pass the tests and still differ from this snapshot. Keep the reference tied to a verified deployment.

### Publish under the personal site

The [Vite build](vite.config.ts) uses relative URLs. Pushing source here does not deploy the website. For an authorized release, copy the contents of `dist/` into `mantras/` in the website repository. Ship both HTML entry points and the matching hashed assets together. The website’s Cloudflare Pages workflow publishes that folder.

Saved libraries are local to the browser and origin. To move an existing library, open the old Workers address in the same browser, choose **Library → Back up**, optionally include observations and import that JSON on the new site.

## The two directions

In the local build, Studio shows the moving ink, predicted height on the seated drawing, pronunciation cue and plot together. Select **Details** for the figure, body guide and graph controls. Open the mantra title for the text and presets. The sliders beside Play open the letter, color, landscape, sound and practice settings. The menu beside **Library** includes saving, export, comparisons and observations. See the [Studio guide](STUDIO.md) for the layout and the [illustration notes](src/studio/art/README.md) for the artwork.

The AUM plot rises with the point on the back. The wash follows the exact height from deep red to violet. Select the THz reading to [explore visible light](STUDIO.md#visible-light) and sample each landmark. Changing the guide preserves the colors. Turn off **Color by height** for the original vermilion.

**Mantra → Body** opens with Aum. Drag along the sweep to inspect any moment. Select a marker to pause deliberately or use the arrow keys to inspect its neighbors. **Om & Amen → Compare side by side** opens a separate word comparison. [Aiṃ versus Aim](SOUNDS.md) shows which mappings distinguish the two nasal endings. **Edit as a body path** turns the phrase into a variation and keeps your original text.

[Oṃ maṇi padme hūṃ](https://www.ramseykilani.ca/mantras/?view=mani) opens on rounded O. Choose **Sanskrit** or **Tibetan**, then select **Compare all six syllables** to inspect a vowel. [The pronunciation notes](HYPOTHESIS.md#the-six-syllable-test) distinguish the readings from their predicted positions. A one-second rest follows the whole phrase by default. Change **Between phrases** in Sound settings.

Open **Pronunciation** beside the text to inspect the current reading, its sources and its Sanskrit approximation. [Try the Mu comparison](https://www.ramseykilani.ca/mantras/?view=mu) to switch the lip gesture. [Test without hints](https://www.ramseykilani.ca/mantras/?view=test&mantra=Mu) compares your own marks with predictions that include or omit the lip correction after you report them.

**Body → Mantra** starts with one point at the heart. Move the number, set a feeling, or add points. **All sounds** shows the alternatives. **Fit one seed to these points** searches for a single sequence that follows two or three targets in order. **Prediction** opens the working hypothesis and range. **Graphs & math** reveals the editable timeline and equations. Try **Rising current** at `/?study=rise`, **Three Aums** at `/?study=aum` or **Surface to deep** at `/?study=depth`.

**Compare maps** lines up seven chakras, three Daoist dantian and four Hevajra wheels. You can also choose continuous height or numerical bands. AUM rises from the base to the crown in our working hypothesis. Other sounds use the same fixed scale. Switch between **Shape s** and [Body height](https://www.ramseykilani.ca/mantras/?plot=height) to compare them. **Range** lets you try a shorter span.

**Test without hints** hides the prediction while you draw the full path or mark individual sounds. You can tag a trial as mental or voiced. **Compare predictions** checks both rising ranges and their midpoint guesses. **Save observation** is optional. **My observations** keeps the other mantras separate from A–U–M. The older **Personal map** and its spatial spectrum remain available on [Spectrum](SPECTRUM.md).

**Fourier** decomposes the normalized movement into frequencies, amplitudes and phases. The inverse reconstructs area and position. AUM takes two components with this encoding. **O and M only** recovers both coefficients from two timed shapes, given those two frequencies. Remove phase or keep fewer components to see the difference. This experiment needs no microphone.

Open **Library → Classic → Try three comparison examples**. The same [two paths and one text](examples/compare.json) can be imported in Classic. **Compare → Classic JSON** saves your own input in the previous format.

[Studio controls, model choices, data handling and limits](STUDIO.md)

## Classic controls

The following describes Classic’s default settings. The switch below the spine also lets you apply the [spectrum model](SPECTRUM.md) to the same input. In Spectrum mode, each point targets one sound, in order.

- **Mantra → Body** accepts Devanagari, IAST and broad IPA. Try `ॐ नमः शिवाय`, `aum namaḥ śivāya` or `/ɐum nɐmɐh ɕiʋaːjɐ/`. Pick a preset from Mantras, Bīja, World or Om & Amen. Use a single script per entry and wrap ambiguous IPA in slashes or square brackets.
- **Body → Mantra** starts with an editable heart example. Drag its number, tap the map to add points, or use the knot buttons and Height slider. Set each feeling and intensity in chanting order. Seed gives one syllable per knot. The three-syllable variation repeats the last sound more softly with longer hums. **View as text** copies the spelling to forward mode so you can compare the uncalibrated map. Return to Body → Mantra to keep editing your knots.
- **Fine-tune the sound** changes phase, openness and aspiration continuously. Letters change at selection thresholds. “Too blunt” opens fine tuning and continuous resolution. Feedback belongs to the current profile and resets when the sound changes.
- **Playback** loops one breath over 4–24 seconds. Pause and drag or keyboard-scrub the waveform to inspect a moment. Choose the aspect graph or hide the graph using the selector. The gold point on the orbit and the gold cursor on the spine follow the same time.
- **0°** shows the Classic axis convention. The reference geometry for A–U–M is in Studio. **45°** is the default. Click the equations for live parameters. GIF exports the labeled figure at 400 × 400 and 20 fps, with the original 10-second cap.
- **Drone** starts an optional Web Audio pacing guide. It uses filtered harmonics and breath noise. No microphone or external audio services are used.
- **Save** adds a snapshot to the browser's local Library. Importing an exported JSON array adds entries to the library after validation. Files contain the chosen knots, tuning and feedback in plain text. Forward-mode text appears in the page URL for sharing. Inverse profiles stay out of the URL.

## Checks

```sh
npm test
npm run build
npm run preview
```

The build covers both entry points. With `npm run dev` running, open [`/tests/studio.html`](tests/studio.html) for silent library, playback and media checks and [`/tests/audio.html`](tests/audio.html) for the Classic drone. `npm run portable -- --verify-media` also emits a self-contained Studio test page.

For a documentation-only review, use the [live acceptance checks](PROJECT_INTENT.md#checks-that-carry-the-intent-into-code). They work without the Studio source or any saved personal observations.

See [SPEC.md](SPEC.md) for the Classic equations, calibration and source map.
