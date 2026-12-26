# Seven sweeps

**Can one rule explain a broad rising Om and a set of shorter, specifically placed sweeps?** We found a conditional geometric match for Om and a candidate for five local sweeps. We did not find independent evidence that the same physics predicts the entire seven-position map. The live instrument retains its published equations.

[Continue in the cloud](CLOUD.md) · [Reproduce the calculations](physics/REPRODUCE.md) · [Detailed results](physics/RESULTS.md) · [What would settle it](physics/NEXT.md)

To build the offline lab from this checkout, run `npm ci` and `node research/build.mjs` from the project root. Open `portable/Seven-Sweeps.html` in Firefox or Chromium. The portable archive includes this file already built.

## Try the two strongest results

**1. Om can end at Crown and still emphasize Brow during the hum.** In the lab, keep the full range and open **Where is Om’s final hum?** The graph remains the same throughout. If A, U and M each take a third of the pass, the last third covers the final quarter of the axis. Its area-weighted center is **87.5%**, exactly the existing Brow marker. The movement continues to Crown. There is no separate Crown sound in this interpretation.

| Full-range Om | Time in Brow | Oval area in Brow | In-band power in Brow | Power in Crown |
|---|---:|---:|---:|---:|
| Whole pass | 14.4% | 15.0% | 14.9% | 6.2% |
| Last third | 43.2% | 60.0% | 63.6% | 25.1% |
| Last 5 of 11 parts | 31.7% | 35.0% | 34.9% | 14.6% |
| Last 2 of 3 parts | 21.6% | 20.0% | 19.9% | 8.3% |

All four rows use exactly the same rising path. The last three isolate M according to [equal durations](https://lakshminarayanlenasia.com/articles/Vijnanabhairava.pdf#page=73), a [3 + 3 + 5 protocol](https://www.jcdr.net/article_fulltext.aspx?id=21111&issn=0973-709x&issue=6&page=VC07+-+VC12&volume=19&year=2025) and a [5 + 10 protocol](https://pubmed.ncbi.nlm.nih.gov/21654968/). Isolating a shorter section changes the Fourier result. The equal-duration source also gives a navel–heart–mouth reading. Under that interpretation, none of the matching 311 endpoint pairs reaches Crown. Taking just its timing is an exploratory combination.

**Try to break it.** Change the display to equal bands. The same final third now has 57.6% of its power in the **seventh** band. Also try 0–95% with Studio’s markers. The M label lands at 92.625%, in Brow. The oval vanishes at 95%, in Crown. A label, a maximum, a time interval and a silent endpoint answer different questions. [Direct calculation and source audit](physics/DIRECT.md) · [Two observed spoken examples](physics/ONSET.md)

**2. A persistent place of articulation can produce five smaller sweeps.** Switch between Studio, Cubic, Local and Fading influence. Compare Motion with Power by region. A short sweep passes when its whole excursion is smaller than Om’s, all frequencies within 1% of its tallest peak are in the proposed region, and that region has more than half its in-band power. The moving dots show positions. Numbers below the spectrum show power.

| Probe | Proposed region | Studio power there | Local excursion | Local peak | Local power there |
|---|---|---:|---:|---:|---:|
| Laṃ | Root | 17.5% | 2.5–8.4% | 6.3% | 99.9% |
| Vaṃ | Sacral | 17.4% | 8.4–20.3% | 15.2% | 98.1% |
| Raṃ | Navel | 15.5% | 20.3–38.1% | 29.7% | 81.6% |
| Yaṃ | Heart | 11.2% | 38.1–61.9% | 50.0% | 84.4% |
| Haṃ | Throat | 10.6% | 61.9–85.6% | 72.3% | 78.2% |
| Śaṃ | Brow in one seven-sound reading | 10.6% | 38.1–61.9% | 50.0% | <0.1% |
| Om | Broad rise, Crown in that reading | 6.2% at Crown | 0–100% | 2.7% and 97.3% | 6.2% at Crown |

In Studio the open vowel and final nasal pass through 2.5% and 97.5% in **every** one of the six short sounds. The excursion must already be at least 95%. Altering the first consonant’s timing alone cannot give a compact sweep. The old table and delayed cubic clock change the tallest peaks while leaving that problem intact. [Historical comparison](results/models.csv) · [Unrestricted onset bound](physics/PREFIX.md)

Local changes one deeper assumption. It treats the vowel and hum as motion **within** an interval set by the first constriction. The intervals come from the whole inventory’s spacing by distance from the teeth, with a halfway position for labiodentals. The dental choice, equal spacing and persistence were chosen while the desired order was known. They do not follow from an airway law. A measured decay of consonant influence from [a French articulatory corpus](https://doi.org/10.5281/zenodo.6390598) greatly weakens localization when transferred to this model.

**Try to break it.** In Model settings select Ṣaṃ. It moves with Raṃ, just as Śaṃ moved with Yaṃ. A place-only rule loses the distinction in how air is shaped. Or use the spacing in the supplied illustration. The lower successes depend on the scale. A drawing of articulation classes cannot supply measured distances to the body.

## Why seven changes the result

Seven locations do not by themselves specify seven different utterances. The [source comparison](UPPER-SOURCES.md) separates the upper readings. Test the complete reading from each source. Combining the best pieces of several would amount to fitting the answer.

* **A voiced sixth before Om.** Neither reading of Sham works with all lower five. Kṣaṃ is a cluster. In 2,464 cluster combinations linked to successful lower settings, none had majority Brow power. A nasal U is a separate suggestion. The apparent match in one acoustic model was sensitive to the nasal inlet geometry. None of 107 variants reproduced more than three of six external pressure thresholds. [Upper checks](UPPER.md) · [Nasal model audit](physics/PORT.md)
* **Om at Brow and silent completion or many letters at Crown.** Silence has no spectral peak. The movement can reach Crown, but a claim about where attention continues would require another measurement. Crown received 13.2% of the equal-weight mean normalized power across Studio’s 49 inventory controls. [Inventory table](results/inventory.csv)
* **Om at both.** A fixed context-independent input produces one distribution. Its two upper portions can both carry power. Assigning two different unique maxima to the same full signal is inconsistent. For the unchanged full pass, the equal strongest lobes are at the lower and upper ends.
* **Om as the broad reference.** All 4,656 rising integer-percent ranges of at least five points are in the lab. Only 63 enter every region, 21 of those also contain all five default local excursions on a fixed scale. In 20, the A, U and M markers are in Root, Heart and Brow while the disappearing shape reaches Crown. These are counts on a grid, not endpoint probabilities. [Every pair](results/ranges.csv)

## How hard did we try to disprove it?

* **Grid search.** The 182,952 nominal settings condense to 45,012 distinct height-and-area predictions with three carrier resolutions. At default resolution, 118 gave five unambiguous matching peak regions, 38 also met the power and extent requirements, 23 survived the full frequency checks. Zero gave all six with either Sham. Even allowing all boundaries to move independently cannot rescue six majority regions in ascending order. More lenient continuous errors tell the same story. [Design](SWEEPS.md) · [Graded results](physics/GRADED.md)
* **Specificity.** The default local rule gives those same five curves to 1,800 ordered sequences of oral consonants. Requiring four semivowels and then one of the four traditional breath or sibilant consonants reduces that number to one of 96. That restriction is prior information. Switching the origin to the lips gives six good regions to a different sequence, Paṃ, Vaṃ, Laṃ, Raṃ, Yaṃ, Haṃ. The apparatus can generate six short sweeps. It does not identify the requested six. [Alternative spellings, hidden targets and place-order proof](physics/SPECIFICITY.md)
* **Acoustics.** An axis learned on unrelated syllables gave one reader six correctly ordered averages and six spans smaller than spoken Oṃ. All six averages lay between 13.8% and 27.8%, only Vaṃ met the spectral criterion and the Oṃ recording failed the rise test. No fixed scale reproduced even the five-way order in all three sources. The speech data consist of pronunciation exercises and connected speech, with many fewer isolated examples than settings. [Projection](physics/MANIFOLD.md) · [Recalibration](physics/CALIBRATION.md) · [Removing shared motion](physics/CONTRAST.md)
* **Physical checks.** A variable-area model identified the corresponding 3D-printed airway in 41 of 44 measurements. Tongue recordings favored the original smooth release over the delayed clock. In a held-out group of 18 French speakers, all 18 had a higher forehead-to-throat vibration ratio for /m/ than /a/ under the primary timing. Matched-frequency checks weakened evidence for an intermediate U. These sensors sample the upper body only. [Results, controls and citations](physics/RESULTS.md)

These counts measure related calculations, not independent discoveries. The associated landmarks were known throughout. A positive calculation can motivate a new prediction. It cannot supply its own experimental validation.

**Recommendation.** Keep Studio and the original Om unchanged. Use the local rule as a contrasting prediction. The most informative next evidence is a synchronized measurement of whether initial differences persist through the shared vowel and closure, including matched control syllables and the actual duration of the hum. [Measurement design](physics/NEXT.md)

## Navigation

- [Reproduction guide and data credits](physics/REPRODUCE.md) · [Aggregate tables](results/README.md) · [Study and solver details](physics/RESULTS.md)
- [Studio equations](../HYPOTHESIS.md) · [Pronunciation](../PRONUNCIATION.md) · [Assumptions](../PROJECT_INTENT.md)
- The standalone file works offline. Its Save CSV button exports the seven displayed paths and spectra. The source archive contains no personal recordings, corpus audio or model weights.
