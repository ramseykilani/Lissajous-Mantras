# Lissajous Mantras

[Open Studio](https://www.ramseykilani.ca/mantras/) · [Dark mode](https://www.ramseykilani.ca/mantras/?theme=dark) · [Live Frequency view](https://www.ramseykilani.ca/mantras/?lens=fourier)

**Working on the project?** Read the [agent guide](AGENTS.md) and [project intent](PROJECT_INTENT.md) first. The latter records what prompted the experiment and which earlier ideas changed after trying them.

## Why this exists

A mantra can be spoken or experienced entirely in the mind. This instrument works two ways as a non-dual external aid focused on **Mantra ↔ Math ↔ Feel in the body**: seeing the math can help guide interoceptive practice, and extending the Om map to all other sounds lets practitioners test the map directly in their own bodies. The letters are pearls on a string. The string is the continuous path. Hide the letters and the path keeps moving.

In A–U–M a tall narrow shape opens through a circle, grows wide and disappears. The **filled area** represents the feeling. At either end it falls to zero. Nothing is drawn there and the clock keeps moving. The starting observation came from meditation.

Can the same rule predict where you feel another mantra? Can a felt path suggest chantable sounds that take you there? The 0–1 scale is dimensionless. Voice pitch is an optional expression. A mathematical reconstruction can be exact while the correspondence with the body remains an open question.

| Question | Where to start |
| --- | --- |
| What did the owner experience? What should survive a redesign? | [Intent, decisions and acceptance checks](PROJECT_INTENT.md) |
| What is calculated? Where could the model be wrong? | [Working hypothesis, equations and experiments](HYPOTHESIS.md) |
| How do I use both directions or export compositions? | [Studio guide and privacy](STUDIO.md) |
| Which pronunciation does a title choose? | [Full pronunciation audit](PRONUNCIATION.md) and [Om, Aim, Amen and Mu](SOUNDS.md) |
| Why does an older picture look different? | [Classic equations](SPEC.md) and [previous Spectrum model](SPECTRUM.md) |

![The filled area rises and falls while position passes through three markers](examples/aum-geometry.svg)

[Studio](https://www.ramseykilani.ca/mantras/) · [No letters](https://www.ramseykilani.ca/mantras/?view=sweep) · [Live Frequency view](https://www.ramseykilani.ca/mantras/?lens=fourier) · [Fourier reconstruction](https://www.ramseykilani.ca/mantras/?view=fourier) · [Set the range](https://www.ramseykilani.ca/mantras/?view=hypothesis)

[Two OM marks](https://www.ramseykilani.ca/mantras/?labels=om&view=fourier) · [Compare body maps](https://www.ramseykilani.ca/mantras/?view=maps) · [Does Mu reverse Aum?](https://www.ramseykilani.ca/mantras/?view=mu)

[Compare Sanskrit and Tibetan](https://www.ramseykilani.ca/mantras/?view=mani) · [Open Tibetan directly](https://www.ramseykilani.ca/mantras/?view=mani&reading=tibetan)

## Which version am I looking at?

This repository publishes [Studio](https://www.ramseykilani.ca/mantras/). The [release check](#reproduce-the-published-build) connects the catalogue in this repository to [website revision `cf83c03`](https://github.com/ramseykilani/ramseykilani-ca/commit/cf83c03b0ce2a72c41f2133e2c7f2f7e54ecf28b). The two repositories have separate histories.

The [original README](https://github.com/ramseykilani/Lissajous-Mantras/blob/57062b2d02b183dc77577126e8a856b1da85bde9/README.md) and [original technical specification](https://github.com/ramseykilani/Lissajous-Mantras/blob/57062b2d02b183dc77577126e8a856b1da85bde9/SPEC.md) describe the earlier source at `57062b2`. Use those for its parser, preset tabs and renderer. The bidirectional Classic release came later.

[Older Workers site](https://lissajous-mantras.kilani-ramsey.workers.dev/) · [Previous body range](https://25abcace-lissajous-mantras.kilani-ramsey.workers.dev/) · [Previous filled sweep](https://121efcad-lissajous-mantras.kilani-ramsey.workers.dev/) · [Previous outline release](https://6d351b6f-lissajous-mantras.kilani-ramsey.workers.dev/) · [Previous Spectrum](https://www.ramseykilani.ca/mantras/?map=spectrum) · [Earlier Studio](https://www.ramseykilani.ca/mantras/?map=legacy)

Studio starts at [index.html](index.html) and [src/studio/main.ts](src/studio/main.ts). It uses the [spoken readings](PRONUNCIATION.md) and includes [Om & Amen](SOUNDS.md).

[Classic is archived in Git](https://github.com/ramseykilani/Lissajous-Mantras/tree/dd8e1b202f22bab25909a46a131b6325ca12769b/classic). Existing bookmarks lead to Studio. The Classic library stays on its original browser and origin. Studio leaves that data untouched.

This is a creative model for personal reflection. The map does not measure the body or predict therapeutic effects. Generated seeds are sound patterns and may have no Sanskrit meaning or traditional use.

## Browse mantras and chants

Open **Mantras** or select the current title. Studio groups [136 readings](PRONUNCIATION.md) by tradition and practice. Open **Hindu** for verses, invocations, breath mantras and bījas, **Buddhist** for Sanskrit, Tibetan, Pāli and East Asian readings, or **Other** for Sikh, Jain, Islamic, Christian, Jewish, Bahá’í and Daoist practices and the comparison sounds.

Open [Vasudhārā](https://www.ramseykilani.ca/mantras/?set=buddhist&mantra=Vasudara) or [Kurukullā](https://www.ramseykilani.ca/mantras/?set=buddhist&mantra=Kurukulle) to switch between four readings. Try searching for `Gayatri`, `Green Tara`, `Pali`, `ਵਾਹਿਗੁਰੂ` or `שמע ישראל`. Search narrows the list while the current reading keeps playing. Select a result to put it on the instrument. The [Studio guide](STUDIO.md#find-a-reading) covers keyboard controls, direct links and pronunciation variants.

## Run locally

```sh
npm ci
npm run dev
```

Open the address Vite prints for Studio. For a single offline copy run `npm run portable` and open `portable/Studio.html`. See [START.txt](examples/START.txt). Use localhost or HTTPS for microphone access and consistent browser storage.

### Reproduce the published build

The [Cloudflare Pages deployment](https://github.com/ramseykilani/ramseykilani-ca/actions/runs/52621038191) used the build from [source commit `5313afb`](https://github.com/ramseykilani/Lissajous-Mantras/tree/5313afb66c1299c2673d978ffb05fd75041e41cc), produced on Linux with Node.js 24.22.3 and npm 11.19.1. To reproduce it from the repository root, use a fresh directory for the release and run the updated verifier from this checkout.

```sh
git worktree add --detach ../mantras-5313afb 5313afb66c1299c2673d978ffb05fd75041e41cc
(cd ../mantras-5313afb && npm ci && npm test && npm run build)
node scripts/verify-release.mjs ../mantras-5313afb/dist
```

The [offline release check](scripts/verify-release.mjs) compares all 21 files with the exact bytes committed under `mantras/` at website revision `cf83c03`, before the site build prefixes the redirect rules. It reports missing, changed or extra files. With no path it checks this checkout’s `dist/`. Use [the project checks](#checks) for later development.

To reproduce the older website release `9142217`, use [source commit `b1cb4c2`](https://github.com/ramseykilani/Lissajous-Mantras/tree/b1cb4c2f5f6771fa8da94edb289cce6b633cb7e9) and its own verifier. That build used Node.js 20.19.4 and npm 10.8.2 on Windows.

### Publish under the personal site

The [Vite build](vite.config.ts) uses relative URLs. Pushing source here does not deploy the website. For an authorized release, copy the contents of `dist/` into `mantras/` in the website repository. Ship the Studio entry point, its matching assets and `_redirects` together. The site build prefixes the old bookmark routes with `/mantras`. The website’s Cloudflare Pages workflow publishes that folder.

Saved libraries are local to the browser and origin. To move an existing library, open the old Workers address in the same browser, choose **Library → Back up** and import that JSON on the new site.

## The two directions

Studio shows the moving ink, predicted height on the seated drawing, pronunciation cue and plot together. Select **Details** for the figure, body guide and graph controls. Choose **Frequency** to watch the oval, rotating phase vectors and harmonic spectrum move together. Open the mantra title for the text and presets. Use the moon or sun beside **Library** to change themes. The sliders beside Play open the letter, theme, color, landscape, sound and practice settings. Choose **System** there to follow your device. The menu beside **Library** includes saving, export and comparisons. See the [Studio guide](STUDIO.md) for the layout and the [illustration notes](src/studio/art/README.md) for the artwork.

The AUM plot rises with the point on the back. The wash follows the exact height from deep red to violet. Select the THz reading to [explore visible light](STUDIO.md#visible-light) and sample each landmark. Changing the guide preserves the colors. Turn off **Color by height** for the original vermilion.

The [body spectrum](https://www.ramseykilani.ca/mantras/?view=carrier) stays beside the seated figure in Studio and Practice. Its width shows relative carrier power for a whole pass. The moving line follows the body marker. Select **Spectrum** in Studio to [inspect the peaks](STUDIO.md#body-spectrum) without moving the playhead.

**Mantra → Body** opens with Aum. Drag along the sweep to inspect any moment. Select a marker to pause deliberately or use the arrow keys to inspect its neighbors. **Om & Amen → Compare side by side** opens a separate word comparison. [Aiṃ versus Aim](SOUNDS.md) shows which mappings distinguish the two nasal endings. **Edit as a body path** turns the phrase into a variation and keeps your original text.

[Oṃ maṇi padme hūṃ](https://www.ramseykilani.ca/mantras/?view=mani) starts with Studio’s A–U–M gesture in Sanskrit and rounded o in the Tibetan reading. Choose **Sanskrit** or **Tibetan**, then select **Compare all six syllables** to inspect a vowel. [The pronunciation notes](HYPOTHESIS.md#the-six-syllable-test) distinguish the readings from their predicted positions. A one-second rest follows the whole phrase by default. Change **Between phrases** in Sound settings.

Open **Pronunciation** beside the text to inspect the current reading, its sources and its sound-to-body table. [Try the Mu comparison](https://www.ramseykilani.ca/mantras/?view=mu) to switch the lip gesture.

**Body → Mantra** starts with one point at the heart. Move the number, set a feeling, or add points. **All sounds** ranks chantable vowels, syllables and sustained hums (never unpronounceable bare stops). **Fit one seed to these points** searches for a single sequence that follows two or three targets in order. **Prediction** opens the working hypothesis and range. **Graphs & math** reveals the editable timeline. Try **Rising current** at `/?study=rise` or **Three Aums** at `/?study=aum`.

**Compare maps** lines up seven chakras, three Daoist dantian and four Hevajra wheels. You can also choose continuous height or numerical bands. Rising AUM is the settled basis. Other sounds use the same fixed scale. Switch between **Shape s** and [Body height](https://www.ramseykilani.ca/mantras/?plot=height) to compare them. **Range** lets you try a shorter span.

**Fourier** decomposes the normalized movement into frequencies, amplitudes and phases. The inverse reconstructs area and position. AUM takes two components with this encoding. **O and M only** recovers both coefficients from two timed shapes, given those two frequencies. Remove phase or keep fewer components to see the difference. This experiment needs no microphone.

[Studio controls, model choices, data handling and limits](STUDIO.md)

## Checks

```sh
npm test
npm run build
npm run preview
```

With `npm run dev` running, open [`/tests/studio.html`](tests/studio.html) for silent chooser, pronunciation, library, playback and media checks. After changing the catalogue run `npm run pronunciation` to refresh the reference. `npm run portable -- --verify-media` also emits a self-contained Studio test page.

For a documentation-only review, use the [live acceptance checks](PROJECT_INTENT.md#checks-that-carry-the-intent-into-code). They work without the Studio source or any saved personal observations.

See [SPEC.md](SPEC.md) for the Classic equations, calibration and source map.
