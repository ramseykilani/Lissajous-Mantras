# Lissajous Mantras

## Start with the intent

Read [PROJECT_INTENT.md](PROJECT_INTENT.md) before changing the experience. Read [HYPOTHESIS.md](HYPOTHESIS.md) for the equations, their assumptions and ways to test them. The owner’s later clarifications in the intent record take precedence over earlier design proposals. If the intended experience is ambiguous, ask the owner before inventing new geometry.

The instrument works two ways as a non-dual external aid focused specifically on **Mantra ↔ Math ↔ Feel in the body**. If the hypothesis holds, seeing the mathematical map helps guide interoceptive practice; at the same time, extrapolating the Om map (oval → circle → oval, rising line on the body, live Frequency/Fourier views) to all other sounds lets practitioners test the map in their own bodies. Other traditional mantra maps (such as English translations or deity imagery) stay outside the app.

## Identify the edition first

- [Studio](STUDIO.md) is the current reference at [ramseykilani.ca/mantras](https://www.ramseykilani.ca/mantras/). Start with the [Studio entry point](src/studio/main.ts) and [continuous sweep](src/math/sweep.ts). See [how to reproduce the published build](README.md#reproduce-the-published-build) to check a specific release.
- [Spectrum](SPECTRUM.md) and earlier Studio remain comparison maps. [Classic](SPEC.md) is archived in Git. Keep it out of Studio’s links, comparisons, library and builds. Old Classic addresses lead to Studio.
- For sounds, read the [pronunciation audit](PRONUNCIATION.md) and [comparison notes](SOUNDS.md). Use the chosen language and reading, then the acoustic-resonance Sanskrit inventory and explicit IPA refinements. English titles are lookup keys, never the pronunciation model.

## Preserve these distinctions

- The path exists without letters. AUM, OM labels and no labels show exactly the same motion. A flat filled oval opens tall, passes through a circle, widens and disappears. Zero area leaves no visible figure. No holds at letters. Rest goes between complete passes. Mental use needs neither voice nor microphone.
- Rising AUM is the settled basis (anchored in both ancient texts and the owner’s interoceptive experience)—do not spend complexity testing contrary directions for Om. Keep height, time, shape position, Fourier frequency and optional pitch distinct. Changing a guide or its resolution must leave the movement intact.
- Do not build or expand in-app subjective reporting/survey workflows. Practitioners test the predictions in real practice and report back directly to the owner, who iterates on the model and code. Keep personal notes, recordings and backups out of the repository.

## Verify and maintain

Use the [acceptance checks](PROJECT_INTENT.md#checks-that-carry-the-intent-into-code) for the affected behavior. The project uses TypeScript, Vite and Vitest. Run `npm test` and `npm run build` for code changes. Run `npm run dev` and open [`/tests/studio.html`](tests/studio.html) for the rendered checks.

When the owner clarifies the experience, update the intent record. When a formula changes, record the assumption, predicted difference and a way to challenge it in the hypothesis. Keep the corresponding checks and pronunciation sources current. A future agent should be able to recover the reasoning without a chat transcript.
