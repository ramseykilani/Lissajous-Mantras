# Lissajous Mantras

## Start with the intent

Read [PROJECT_INTENT.md](PROJECT_INTENT.md) before changing the experience. Read [HYPOTHESIS.md](HYPOTHESIS.md) for the equations, their assumptions and ways to test them. The owner’s later clarifications in the intent record take precedence over earlier design proposals. If the intended experience is ambiguous, ask the owner before inventing new geometry.

The instrument tests a first-person observation in two directions. Can a sound predict a felt movement? Can a felt movement suggest sounds that evoke it? A numerical round trip tests the implementation. The second question requires a fresh report.

## Identify the edition first

- [Studio](STUDIO.md) is the current reference at [ramseykilani.ca/mantras](https://www.ramseykilani.ca/mantras/). Start with the [Studio entry point](src/studio/main.ts) and [continuous sweep](src/math/sweep.ts). See [how to reproduce the published build](README.md#reproduce-the-published-build) to check a specific release.
- [Classic](SPEC.md), [Spectrum](SPECTRUM.md) and earlier Studio are comparisons. Keep them available. Their traces, coordinate conventions and lookup tables belong to those models.
- For sounds, read the [pronunciation audit](PRONUNCIATION.md) and [comparison notes](SOUNDS.md). Use the chosen language and reading, then the Sanskrit inventory and explicit IPA refinements. English titles are lookup keys.

## Preserve these distinctions

- The path exists without letters. AUM, OM labels and no labels show exactly the same motion. A flat filled oval opens tall, passes through a circle, widens and disappears. Zero area leaves no visible figure. No holds at letters. Rest goes between complete passes. Mental use needs neither voice nor microphone.
- Studio tests a rising AUM on one shared scale. Keep height, time, shape position, Fourier frequency and optional pitch distinct. Changing a guide or its resolution must leave the movement intact.
- Keep the requested target, the model’s prediction and the person’s report separate. Preserve contrary observations, no sensation, skipped answers, ties and earlier rule versions. Keep personal notes, recordings and backups out of the repository.

## Verify and maintain

Use the [acceptance checks](PROJECT_INTENT.md#checks-that-carry-the-intent-into-code) for the affected behavior. The project uses TypeScript, Vite and Vitest. Run `npm test` and `npm run build` for code changes. Run `npm run dev` and open [`/tests/studio.html`](tests/studio.html) for the rendered checks.

When the owner clarifies the experience, update the intent record. When a formula changes, record the assumption, predicted difference and a way to challenge it in the hypothesis. Keep the corresponding checks and pronunciation sources current. A future agent should be able to recover the reasoning without a chat transcript.
