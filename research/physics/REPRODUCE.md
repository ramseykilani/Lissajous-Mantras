# Reproduce the seven-sweep comparison

The [research overview](../README.md) distinguishes the simulated carrier, acoustics, physical sensors and felt location. This folder is separate from the deployed application. The portable archive includes the matching source and an offline HTML file. Open `portable/Seven-Sweeps.html` directly in a recent Firefox or Chromium browser. No server, microphone, login or external font is needed for that file. Web links in the notes are optional.

For the interrupted shared-scale scans use the [cloud continuation guide](../CLOUD.md). The checkpoint files are optional and included on the Git branch. The source-only archive supports a fresh calculation without them.

## Start without any recordings

Use the root that contains `package.json`. The reference uses Node.js 20.19.4, npm 10.8.2 and 64-bit CPython 3.11.0. Use a virtual environment outside the source tree. Keep the pinned numerical versions for the closest numerical comparison.

```sh
npm ci
npm test
npm run build
node node_modules/typescript/bin/tsc -p research/tsconfig.json
node research/build.mjs
python -m pip install -r research/physics/requirements-core.txt
python research/physics/test_core.py
python research/physics/reproduce.py core
```

- `npm test` includes the original app suite as well as the earlier exploratory trial and the research checks. `npm run build` builds the ordinary site. The next two commands type-check the separate lab and write the single portable file. No research page is added to the production build.
- The Python unit tests are inexpensive. They check a single-frequency control, silence, independent DFT and phase calculations, all rational scoring boundaries, mass assignment against exhaustive cuts, a distance metric against SciPy, and an arbitrary-prefix certificate on sampled replacements.
- `core` uses Node to export the motion and numerical reference transforms from the actual parser. It rebuilds the main simulations, all standard comparison and endpoint tables, the broader inventory control, the study design simulation, the wall geometry scan, continuous density checks and the analytic bounds. [The independent calculation](../envelope.mjs) reruns the common-envelope obstruction directly from the exported traces. [The second version](windows.py) repeats it on native, 16× denser and continuously integrated bands. The broader numerical runs can take many minutes on a CPU. The tables are checked by default. A later command with `--write` explicitly replaces aggregate snapshots. The raw data and log folder defaults to the system temp directory under `Studio-physics-20261224`. Set `STUDIO_PHYSICS_DATA` to any writable directory **outside the project** to isolate a run. Use a fresh directory when the data version or generation code changes. The files in that cache are private to the calculation.
- For a short cross-check after installing the core dependencies, run `node node_modules/vite-node/vite-node.mjs research/export.mjs`, then `python research/physics/om.py` and `python research/physics/ranges.py`. The cache contains `studio.json`, `om.json` and `ranges.json`. The commands print the key positions and counts without the full sweep search.
- For the screen checks run `npm run dev`, open `/tests/studio.html` on the printed origin, and inspect the result. [check-browser.cjs](../check-browser.cjs) opens the standalone file with the network disabled. Run it with `node research/check-browser.cjs` if Playwright, Firefox and Chromium are available to Node. These are development checks. Playwright is not a runtime dependency. The script checks all seven lanes, presets, CSV export, the 4,656-pair display, timing, playback, silence, guide changes and eight viewport widths per engine.

- An optional additional search after `core` is `python research/physics/reproduce.py windows`. It enumerates common rectangular time windows and two smooth alternatives as described in [WINDOWS.md](WINDOWS.md). Allow additional CPU time. The main certificate for arbitrary shared nonnegative gain is already included in `core`. Rerun just that proof with `node research/envelope.mjs` or `python research/physics/windows.py --certificate` after export.

### Versions

The Studio source snapshot is `0f1a3fd495c964a00da82d2f69ddd06b8adc8a37`. The website uses separate revision numbers. On the reference run the live entry script `studio-BAPoTwgn.js` and stylesheet `studio-CVhl5WYL.css` matched the local production files byte for byte. Website contents can change. For the historical comparison [export.mjs](../export.mjs) rebuilds the older equations from `c75bd4fed06e9e844cbde44f44ee44e67173ee68` using `git show`. It retains the current parser’s phoneme IDs. The research branch and portable source archive carry this revision’s math and phonetics subset under `research/historical/` for a replay without Git. A shallow checkout without that folder needs the historical commit. No code from the old build replaces a current Studio module.

## Optional empirical replay

The simulation does not require the following downloads. The measurements do. Review the sources and conditions below, especially the noncommercial teaching material. The external pass uses substantial CPU time, multiple gigabytes of range requests and local space, numerical inference models and many small research files. The reference cache excluding installed packages and duplicate replays occupied approximately 3.4 GB. Leave extra space for model dependencies and temporary files. No files are sent back to a corpus provider.

```sh
python -m pip install -r research/physics/requirements.txt
python research/physics/reproduce.py download --network
python research/physics/reproduce.py cached
```

Run `core` first with the **same** cache. The `download` stage obtains the public inputs, computes timing and extracted features, and keeps them outside the repository. It streams selected speech and trajectory shards. The `cached` stage blocks outbound Python connections, reruns the analyses from the stored inputs and compares the resulting aggregate files. It does not re-run the streaming extractors. `full --network` combines core, data acquisition, re-analysis and the extended timing and scale searches. The initial full-scale tables are pending. Use the separate stages in the cloud guide to generate them before comparing to them. `verify` checks already-generated core and empirical tables plus the unit tests. Each stage writes a separate `run-*.log` in the cache. For a failed stage, review that log, correct the problem and use the appropriate target with `--resume` and the failed Python step name, for example `python research/physics/reproduce.py cached --resume movement`. This requires all preceding inputs to be present. For errors in the initial export, start `core` again. Scripts can reuse expensive feature files. A numerical replay from existing features is different from a new data acquisition.

- The runner sets UTF-8, one OpenMP and BLAS thread, and no Python bytecode. Avoid Python’s `-O` flag. Some checks use assertions. When comparing results across operating systems, BLAS versions, CPU kernels or MP3 decoders, inspect small floating point differences and tied maxima. [aggregate.py](aggregate.py) rounds CSV and JSON values at ten decimal places for comparison. A mismatch needs inspection before replacing any reference numbers.
- [download.py](download.py) verifies the two scientific ZIPs by repository checksum and the Dresden members by CRC. The two PDF extractions use SHA-256 checks. The HTTP readers require byte ranges with known sizes. For the Dresden case, placing the authors’ `dvtd.zip` in the cache enables reading the same members locally. [phones.py](phones.py) pins both public checkpoints and verifies their safetensors digests. The corpus readers pin specific Hugging Face revisions. The linked lesson pages may change. [exercises.csv](../results/exercises.csv) identifies the exact public files by digest without including the speech.
- [reproduce.py](reproduce.py) is the authoritative execution order. Numerical and stored feature stages are plainly separated. [Table definitions](../results/README.md) describe the reported subset. All source curves, controls, dense grids and supplementary aggregates remain in the cache when recalculated. None of the statistical analyses affects the site build.

## Sources, attribution and limits

The changes here are numerical feature extraction, transformations and aggregate comparisons. No corpus recordings, images, tracked contours, original utterance text, identified participants or model weights are part of the portable output. Consult each provider for its own reuse conditions. The source archive grants no new rights to third-party works.

| Data or method | Version used and credit |
|---|---|
| Repeated articulator motion | Stephan R. Kuberski and Adamantios I. Gafos, [Zenodo 2273898](https://doi.org/10.5281/zenodo.2273898), `signals.zip`, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [PLOS ONE paper](https://doi.org/10.1371/journal.pone.0213851). We recomputed normalized release and closure errors. |
| PB2007 | Pierre Badin, Gérard Bailly, Atef Ben Youssef, Frédéric Elisei, Christophe Savariaux and Thomas Hueber, [French acoustic-articulatory database](https://doi.org/10.5281/zenodo.6390598). Record metadata lists CC BY 4.0, the in-archive README says CC BY-SA. Retain both notices and the requested citation to A. Ben Youssef, P. Badin, G. Bailly and P. Heracleous, *Acoustic-to-articulatory inversion using speech recognition and trajectory formation based on phoneme hidden Markov models*, Interspeech 2009, 2255–2258. We used movement contrasts and timing. |
| 3D replicas and transfers | Peter Birkholz, Steffen Kürbis, Simon Stone, Patrick Häsner, Rémi Blandin and Mario Fleischer, [Dresden dataset v1](https://doi.org/10.6084/m9.figshare.11897187.v1), CC0. [Scientific Data](https://doi.org/10.1038/s41597-020-00597-w). We reduced the meshes and scored transfer curves. |
| Oral and nasal geometry | See [port audit](PORT.md), [acoustic energy analysis](ENERGY.md) and their primary references. Inputs include [Pruthi et al., Fig. 1](https://www.isca-archive.org/interspeech_2006/pruthi06_interspeech.pdf#page=2), [Story 2008](https://pmc.ncbi.nlm.nih.gov/articles/PMC2377017/), [Story et al. 2018](https://bpb-us-e2.wpmucdn.com/sites.arizona.edu/dist/f/80/files/2023/10/Story_Vorperian_etal_2018-1.pdf) and [Bunton and Story](https://pmc.ncbi.nlm.nih.gov/articles/PMC3638741/). Numerical cross-sections and thresholds are used for calculation. |
| MRI tracks | Xuan Shi, Yubin Zhang, Yijing Lu, Marcus Ma, Tiantian Feng, Asterios Toutios, Haley Hsu, Louis Goldstein and Shrikanth Narayanan, [75-Speaker Annot-16](https://doi.org/10.5281/zenodo.18931763), CC BY 4.0 record. See [the exact subset and the source publication](PLACE.md). Only derived statistics of the specified VCV tracks are reported. |
| Contact vibrations | Julien Hauret, Malo Olivier, Thomas Joubaud, Christophe Langrenne, Sarah Poirée, Véronique Zimpfer and Éric Bavu, [VibraVox](https://doi.org/10.1016/j.specom.2025.103238), [speech data](https://huggingface.co/datasets/Cnam-LMSSC/vibravox) CC BY 4.0 at `cc59d58fa5859c5b8d82cf2f2d6bde0490550b8e`. [Headset phonemizer](https://huggingface.co/Cnam-LMSSC/phonemizer_headset_microphone). We calculated contrasts and checked transfer to disjoint speakers. |
| Connected Sanskrit | Prathosh AP, IISc Bengaluru, 2026. [Su-śrotā](https://huggingface.co/datasets/prathoshap/sushrota-sanskrit-asr-data), CC BY 4.0 at `9ea73b50734901a5fabbb98233e062a05d1b71f0`. [Vakyansh Sanskrit model](https://huggingface.co/Harveenchadha/vakyansh-wav2vec2-sanskrit-sam-60). [Reading and alignment decisions](READINGS.md). |
| Individual exercises | A. K. Aruna’s [Sanskrit Reading Tutor](https://upasanayoga.org/SG-Tutor.htm), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), isolated spoken exercises only for noncommercial research. [Wikimedia alphabet pronunciations](https://commons.wikimedia.org/wiki/Category:Devanagari_pronunciation), including the [public domain example](https://commons.wikimedia.org/wiki/File:Sa-%E0%A4%B2.ogg), and Tito Dutta’s [CC0 Om](https://commons.wikimedia.org/wiki/File:Om.ogg). The first open-vowel control uses [Introductory Sanskrit](SPATIAL.md). The source-specific method and caveats are in [ISOLATED.md](ISOLATED.md). |

The lab reuses the project’s own Studio ink and seated figure. Its inlined Newsreader and DM Sans font license notices are embedded in the HTML. The Sanskrit Academy illustration supplied by the owner is represented only by the five approximate dot centers used to check spacing.
